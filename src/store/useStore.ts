import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { AppState, FoodItem, MealEntry, UserProfile, SyncRequest } from '../types';
import { apiClient } from '../services/api';

// Helper to generate UUIDs
const generateId = () => Math.random().toString(36).substring(2, 15);

// Storage Key
const STORAGE_KEY = 'nutritrack-store';

interface Store extends AppState {
    hydrate: () => Promise<void>;
}

export const useStore = create<Store>((set, get) => ({
    user: null,
    logs: {},
    savedFoods: [],
    syncQueue: [],

    setUser: (user: UserProfile) => {
        set({ user });
        saveState(get());
    },

    addFoodToLog: async (date: string, entry: Omit<MealEntry, 'id'>) => {
        const state = get();
        const currentLog = state.logs[date] || { date, entries: [], waterIntake: 0 };
        const newEntry: MealEntry = { ...entry, id: generateId() };

        // 1. Optimistic Update
        const updatedLog = {
            ...currentLog,
            entries: [...currentLog.entries, newEntry]
        };

        set({
            logs: { ...state.logs, [date]: updatedLog }
        });
        saveState(get());

        // 2. API Call with Fallback
        try {
            if (state.user) {
                await apiClient.logFood({
                    foodId: entry.foodId,
                    date,
                    mealType: entry.mealType,
                    quantity: entry.quantity
                });
            }
        } catch (error) {
            console.warn('Offline or API error, queuing sync request', error);
            const req: SyncRequest = {
                id: generateId(),
                type: 'ADD_LOG',
                payload: { date, entry: newEntry }, // Payload needs to generally match what we need to replay
                timestamp: Date.now(),
                retryCount: 0
            };
            set(s => ({ syncQueue: [...s.syncQueue, req] }));
            saveState(get());
        }
    },

    removeFoodFromLog: async (date: string, entryId: string) => {
        const state = get();
        const currentLog = state.logs[date];
        if (!currentLog) return;

        // 1. Optimistic Update
        const updatedLog = {
            ...currentLog,
            entries: currentLog.entries.filter(e => e.id !== entryId)
        };

        set({
            logs: { ...state.logs, [date]: updatedLog }
        });
        saveState(get());

        // 2. API Call
        try {
            if (state.user) {
                await apiClient.deleteLogEntry(entryId);
            }
        } catch (error) {
            console.warn('Offline or API error, queuing sync request', error);
            const req: SyncRequest = {
                id: generateId(),
                type: 'REMOVE_LOG',
                payload: { id: entryId },
                timestamp: Date.now(),
                retryCount: 0
            };
            set(s => ({ syncQueue: [...s.syncQueue, req] }));
            saveState(get());
        }
    },

    saveFood: (food: FoodItem) => {
        const state = get();
        set({ savedFoods: [...state.savedFoods, food] });
        saveState(get());
    },

    processSyncQueue: async () => {
        const state = get();
        if (state.syncQueue.length === 0) return;

        console.log(`Processing ${state.syncQueue.length} offline requests...`);

        const remainingQueue: SyncRequest[] = [];

        for (const req of state.syncQueue) {
            try {
                if (req.type === 'ADD_LOG') {
                    // Replay logic - adapting payload to API expected format
                    // Note: In a real app we might need to store the raw API payload in the sync request
                    const { date, entry } = req.payload;
                    await apiClient.logFood({
                        foodId: entry.foodId,
                        date: date,
                        mealType: entry.mealType,
                        quantity: entry.quantity
                    });
                } else if (req.type === 'REMOVE_LOG') {
                    await apiClient.deleteLogEntry(req.payload.id);
                }
                // Success - do not add to remainingQueue
            } catch (e) {
                console.error('Failed to sync request', req.id, e);
                remainingQueue.push({ ...req, retryCount: req.retryCount + 1 });
            }
        }

        set({ syncQueue: remainingQueue });
        saveState(get());
    },

    hydrate: async () => {
        console.log('Store: hydrate (IDB) called');
        try {
            // 1. Load from IndexedDB
            const stored = await idbGet(STORAGE_KEY) as Partial<AppState> | undefined;
            if (stored) {
                console.log('Store: Data found in IDB', Object.keys(stored));
                set(stored);
            }

            // 2. Migration from localStorage (One-time)
            const localLegacy = localStorage.getItem('nutrition-app-state');
            if (localLegacy && !stored) {
                console.log('Store: Migrating from localStorage');
                try {
                    const parsed = JSON.parse(localLegacy);
                    set(parsed);
                    await idbSet(STORAGE_KEY, parsed); // Save to IDB
                    localStorage.removeItem('nutrition-app-state'); // Cleanup
                } catch (e) {
                    console.error('Migration failed', e);
                }
            }

            // 3. Attempt Sync
            get().processSyncQueue();

            // 4. Register Online Listener
            window.addEventListener('online', () => {
                console.log('Network restored, processing queue...');
                get().processSyncQueue();
            });

        } catch (e) {
            console.error('Failed to hydrate state', e);
        }
    }
}));

// Debounced save to IDB
let saveTimeout: ReturnType<typeof setTimeout> | undefined;
const saveState = (state: Store) => {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { hydrate, ...stateToSave } = state;
        idbSet(STORAGE_KEY, stateToSave).catch(err =>
            console.error('Failed to save to IDB', err)
        );
    }, 1000);
};
