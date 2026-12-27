import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { apiClient } from '../services/api';
import { User, Mail, Activity, Scale, Ruler, Target, Loader2, Save, AlertCircle } from 'lucide-react';

export const Profile = () => {
    const { user, setUser } = useStore();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const [formData, setFormData] = useState({
        name: '',
        age: '',
        weight: '',
        height: '',
        gender: 'male',
        activityLevel: 'moderate',
        goal: 'maintain'
    });

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || '',
                age: user.age?.toString() || '',
                weight: user.weight?.toString() || '',
                height: user.height?.toString() || '',
                gender: user.gender || 'male',
                activityLevel: user.activityLevel || 'moderate',
                goal: user.goal || 'maintain'
            });
        }
    }, [user]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });
        setLoading(true);

        try {
            const data = {
                ...formData,
                age: Number(formData.age),
                weight: Number(formData.weight),
                height: Number(formData.height)
            };

            const response = await apiClient.updateProfile(data);
            setUser(response.user);
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (err: any) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile.' });
        } finally {
            setLoading(false);
        }
    };

    if (!user) return null;

    return (
        <div className="max-w-4xl mx-auto p-4 space-y-6">
            <div className="bg-card rounded-xl shadow-sm border border-border p-6">
                <div className="flex items-center space-x-4 mb-6">
                    <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Profile Settings</h1>
                        <p className="text-muted-foreground">Manage your account and physical profile</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Account Info */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-medium text-foreground border-b pb-2">Account Information</h3>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Full Name</label>
                                <input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Email</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <input
                                        type="email"
                                        value={user.email}
                                        disabled
                                        className="block w-full pl-10 pr-3 py-2 border border-input rounded-md bg-muted text-muted-foreground cursor-not-allowed"
                                    />
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">Email cannot be changed</p>
                            </div>
                        </div>

                        {/* Physical Stats */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-medium text-foreground border-b pb-2">Physical Profile</h3>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Age</label>
                                    <input
                                        name="age"
                                        type="number"
                                        value={formData.age}
                                        onChange={handleChange}
                                        className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Gender</label>
                                    <select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleChange}
                                        className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                    >
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Weight (kg)</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Scale className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                        <input
                                            name="weight"
                                            type="number"
                                            value={formData.weight}
                                            onChange={handleChange}
                                            className="block w-full pl-9 pr-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Height (cm)</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Ruler className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                        <input
                                            name="height"
                                            type="number"
                                            value={formData.height}
                                            onChange={handleChange}
                                            className="block w-full pl-9 pr-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Activity Level</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Activity className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <select
                                        name="activityLevel"
                                        value={formData.activityLevel}
                                        onChange={handleChange}
                                        className="block w-full pl-10 pr-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                    >
                                        <option value="sedentary">Sedentary (Office job)</option>
                                        <option value="light">Light (Exercise 1-3x/week)</option>
                                        <option value="moderate">Moderate (Exercise 4-5x/week)</option>
                                        <option value="active">Active (Daily exercise)</option>
                                        <option value="very_active">Very Active (Physical job)</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Goal</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Target className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <select
                                        name="goal"
                                        value={formData.goal}
                                        onChange={handleChange}
                                        className="block w-full pl-10 pr-3 py-2 border border-input rounded-md bg-background text-foreground focus:ring-primary focus:border-transparent"
                                    >
                                        <option value="cut">Lose Weight</option>
                                        <option value="maintain">Maintain Weight</option>
                                        <option value="bulk">Gain Muscle</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    {message.text && (
                        <div className={`rounded-md p-4 flex items-start ${message.type === 'error' ? 'bg-destructive/15 text-destructive' : 'bg-green-500/15 text-green-600'}`}>
                            <AlertCircle className="h-5 w-5 mt-0.5 mr-2 flex-shrink-0" />
                            <p className="text-sm">{message.text}</p>
                        </div>
                    )}

                    <div className="flex justify-end pt-4 border-t">
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center justify-center py-2.5 px-6 border border-transparent rounded-lg shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? (
                                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                            ) : (
                                <Save className="h-5 w-5 mr-2" />
                            )}
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
