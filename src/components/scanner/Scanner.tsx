import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { getProductByBarcode } from '../../services/open-food-facts';
import type { FoodItem } from '../../types';
import { Loader2, Check } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function Scanner() {
    const [scannedFood, setScannedFood] = useState<FoodItem | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const scannerRef = useRef<Html5QrcodeScanner | null>(null);
    const { addFoodToLog } = useStore();

    useEffect(() => {
        const timer = setTimeout(() => {
            if (!scannerRef.current) {
                const scanner = new Html5QrcodeScanner(
                    'reader',
                    { fps: 10, qrbox: { width: 250, height: 250 } },
                    false
                );
                scanner.render(onScanSuccess, onScanFailure);
                scannerRef.current = scanner;
            }
        }, 100);

        return () => {
            clearTimeout(timer);
            if (scannerRef.current) {
                scannerRef.current.clear().catch(console.error);
            }
        };
    }, []);

    async function onScanSuccess(decodedText: string) {
        if (loading || scannedFood) return;
        try {
            if (scannerRef.current) scannerRef.current.pause();
            setLoading(true);
            setError(null);

            const product = await getProductByBarcode(decodedText);
            if (product) {
                setScannedFood(product);
            } else {
                setError('Product not found in database.');
                if (scannerRef.current) scannerRef.current.resume();
            }
        } catch {
            setError('Failed to fetch product data.');
            if (scannerRef.current) scannerRef.current.resume();
        } finally {
            setLoading(false);
        }
    }

    function onScanFailure(error: unknown) {
        console.warn(`Code scan error = ${error}`);
    }

    function handleLogFood() {
        if (!scannedFood) return;
        const today = new Date().toISOString().split('T')[0];
        addFoodToLog(today, {
            food: scannedFood,
            foodId: scannedFood.id,
            quantity: 1,
            mealType: 'snack',
        });
        resetScanner();
    }

    function resetScanner() {
        setScannedFood(null);
        setError(null);
        if (scannerRef.current) scannerRef.current.resume();
    }

    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold">Scan Barcode</h2>

            <div className="relative overflow-hidden rounded-xl border bg-black">
                <div id="reader" className="w-full h-[300px] bg-black text-white"></div>
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
                        <Loader2 className="w-10 h-10 animate-spin text-white" />
                    </div>
                )}
            </div>

            {error && (
                <div className="p-4 bg-destructive/10 text-destructive rounded-lg text-sm">
                    {error}
                    <button onClick={resetScanner} className="ml-2 underline font-medium">Try Again</button>
                </div>
            )}

            {scannedFood && (
                <div className="bg-card border rounded-lg p-4 shadow-lg animate-in slide-in-from-bottom-4">
                    <div className="flex gap-4">
                        {scannedFood.image && (
                            <img src={scannedFood.image} alt={scannedFood.name} className="w-20 h-20 object-cover rounded-md" />
                        )}
                        <div className="flex-1">
                            <h3 className="font-bold line-clamp-1">{scannedFood.name}</h3>
                            <p className="text-sm text-muted-foreground">{scannedFood.brand}</p>
                            <div className="flex gap-2 mt-2 text-sm">
                                <span className="bg-secondary px-2 py-0.5 rounded">{scannedFood.calories} kcal</span>
                                <span className={`px-2 py-0.5 rounded text-white ${scannedFood.qualityScore > 50 ? 'bg-green-500' : 'bg-orange-500'}`}>
                                    Score: {scannedFood.qualityScore}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2 mt-4">
                        <button onClick={resetScanner} className="flex-1 py-2 border rounded-lg hover:bg-secondary transition">
                            Cancel
                        </button>
                        <button onClick={handleLogFood} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition flex items-center justify-center gap-2">
                            <Check className="w-4 h-4" /> Log Food
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
