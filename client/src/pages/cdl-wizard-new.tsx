/**
 * CDL Public Wizard - Customer Facing Page (Redesigned)
 * Inspired by TheBingeTown design with clean white background
 */

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Check, User, IndianRupee, CheckCircle } from "lucide-react";

export default function CDLWizard() {
    const [, navigate] = useLocation();
    const { toast } = useToast();
    const [currentStep, setCurrentStep] = useState(1);
    const [token, setToken] = useState("");

    // Customer selections
    const [selectedTheme, setSelectedTheme] = useState<any>(null);
    const [specialPersonName, setSpecialPersonName] = useState("");
    const [selectedCakes, setSelectedCakes] = useState<any[]>([]);
    const [selectedDecorations, setSelectedDecorations] = useState<any[]>([]);
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customRequests, setCustomRequests] = useState("");

    // Get token from URL
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        let urlToken = params.get("token");

        if (!urlToken) {
            const pathParts = window.location.pathname.split("/cdl/");
            if (pathParts.length > 1 && pathParts[1]) {
                urlToken = pathParts[1];
            }
        }

        if (urlToken) {
            const cleanToken = urlToken.split("?")[0].split("/")[0].trim();
            setToken(cleanToken);
        }
    }, []);

    // Load CDL data
    const { data: cdlData, isLoading } = useQuery({
        queryKey: ["/api/cdl/public", token],
        queryFn: async () => {
            const response = await fetch(`/api/cdl/public/${token}`);
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to load CDL data");
            }
            return await response.json();
        },
        enabled: !!token,
        retry: 2,
    });

    // Submit mutation
    const submitMutation = useMutation({
        mutationFn: async () => {
            const response = await fetch(`/api/cdl/public/${token}/submit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customerName,
                    customerPhone,
                    selectedTheme: selectedTheme ? { id: selectedTheme.id } : null,
                    selectedCakes: selectedCakes.map(c => ({ id: c.id, quantity: c.quantity || 1 })),
                    selectedDecorations: selectedDecorations.map(d => ({ id: d.id, quantity: d.quantity || 1 })),
                    customRequests,
                    specialPersonName,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to submit");
            }

            return await response.json();
        },
        onSuccess: () => {
            setCurrentStep(5);
            toast({ title: "Success!", description: "Your preferences have been saved!" });
        },
        onError: (error: Error) => {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        },
    });

    const handleThemeSelect = (theme: any) => {
        setSelectedTheme(theme);
    };

    const handleCakeToggle = (cake: any) => {
        const existing = selectedCakes.find(c => c.id === cake.id);
        if (existing) {
            setSelectedCakes(selectedCakes.filter(c => c.id !== cake.id));
        } else {
            setSelectedCakes([...selectedCakes, { ...cake, quantity: 1 }]);
        }
    };

    const handleDecorationToggle = (deco: any) => {
        const existing = selectedDecorations.find(d => d.id === deco.id);
        if (existing) {
            setSelectedDecorations(selectedDecorations.filter(d => d.id !== deco.id));
        } else {
            setSelectedDecorations([...selectedDecorations, { ...deco, quantity: 1 }]);
        }
    };

    const calculateTotals = () => {
        const themeTotal = selectedTheme?.price || 0;
        const cakesTotal = selectedCakes.reduce((sum, c) => sum + (c.price * (c.quantity || 1)), 0);
        const decorationsTotal = selectedDecorations.reduce((sum, d) => sum + (d.price * (d.quantity || 1)), 0);

        const subtotal = themeTotal + cakesTotal + decorationsTotal;

        // Use overall Available Credits only (ignore category caps)
        const totalAvailable = cdlData?.points?.totalPoints || 0;
        const totalPointsUsed = Math.min(subtotal, totalAvailable);
        const finalAmount = Math.max(0, subtotal - totalPointsUsed);

        return {
            subtotal,
            totalPointsUsed,
            finalAmount,
        };
    };

    const totals = calculateTotals();
    const progress = (currentStep / 5) * 100;

    if (isLoading || !token) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mb-4 mx-auto" />
                    <p className="text-gray-600">Loading your experience...</p>
                </div>
            </div>
        );
    }

    if (!cdlData) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-4">
                <Card className="max-w-md">
                    <CardContent className="p-8 text-center">
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h2>
                        <p className="text-gray-600">This link is invalid or has expired.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white py-6 md:py-12 px-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8 md:mb-12">
                    <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-3">
                        ROSAE Theatre
                    </h1>
                    <p className="text-gray-600 text-lg mb-6">Customize Your Perfect Experience</p>
                    {cdlData.points.totalPoints > 0 && (
                        <div className="inline-flex items-center gap-3 bg-green-50 border-2 border-green-200 rounded-full px-6 py-3">
                            <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                                <IndianRupee className="w-4 h-4 text-white" />
                            </div>
                            <div className="text-left">
                                <p className="text-xs text-green-700 font-medium">Available Credits</p>
                                <p className="text-green-600 font-bold text-xl">₹{cdlData.points.totalPoints}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Progress Dots */}
                <div className="flex justify-center items-center gap-2 mb-10">
                    {[1, 2, 3, 4, 5].map((step) => (
                        <div
                            key={step}
                            className={`h-2 rounded-full transition-all duration-300 ${
                                step === currentStep ? "w-8 bg-purple-600" : step < currentStep ? "w-2 bg-purple-400" : "w-2 bg-gray-300"
                            }`}
                        />
                    ))}
                </div>

                {/* Step 1: Theme Selection */}
                {currentStep === 1 && (
                    <div className="space-y-8">
                        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 text-center">
                            Choose Your Occasion
                        </h2>

                        {/* Theme Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
                            {(cdlData.themes || []).map((theme: any) => (
                                <div
                                    key={theme.id}
                                    onClick={() => handleThemeSelect(theme)}
                                    className="cursor-pointer group"
                                >
                                    <div className={`relative rounded-3xl p-6 md:p-8 lg:p-10 transition-all duration-300 ${
                                        selectedTheme?.id === theme.id
                                            ? "bg-purple-100 shadow-xl"
                                            : "bg-gray-50 hover:bg-purple-50 hover:shadow-lg"
                                    }`}>
                                        <div className="aspect-square flex items-center justify-center">
                                            <img
                                                src={theme.imageUrl}
                                                alt={theme.name}
                                                className="w-full h-full object-contain"
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = 'https://via.placeholder.com/300x300/EDE9FE/7C3AED?text=' + theme.name;
                                                }}
                                            />
                                        </div>
                                        {selectedTheme?.id === theme.id && (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <div className="bg-white rounded-full p-4 shadow-2xl border-4 border-purple-500">
                                                    <Check className="w-10 h-10 md:w-12 md:h-12 text-purple-600" />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <h3 className="text-center mt-4 text-base md:text-lg font-semibold text-gray-800">
                                        {theme.name}
                                    </h3>
                                </div>
                            ))}
                        </div>

                        {/* Special Person Name Input */}
                        {selectedTheme && (
                            <Card className="max-w-2xl mx-auto border-gray-200 shadow-lg animate-in fade-in slide-in-from-bottom duration-500">
                                <CardContent className="p-6 md:p-8">
                                    <Label htmlFor="specialPersonName" className="text-gray-900 font-semibold text-lg mb-4 block">
                                        Nick name of {selectedTheme.name.toLowerCase().includes('birthday') ? 'birthday person' : 'special person'} *
                                    </Label>
                                    <Input
                                        id="specialPersonName"
                                        value={specialPersonName}
                                        onChange={(e) => setSpecialPersonName(e.target.value)}
                                        placeholder="Enter their name"
                                        className="h-14 text-lg border-2 border-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 rounded-xl"
                                    />
                                    <Button
                                        onClick={() => setCurrentStep(2)}
                                        disabled={!specialPersonName.trim()}
                                        className="w-full mt-6 bg-purple-600 hover:bg-purple-700 text-white h-14 text-lg rounded-xl shadow-lg disabled:opacity-50"
                                    >
                                        Continue <ChevronRight className="w-5 h-5 ml-2" />
                                    </Button>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}

                {/* Step 2: Cake Selection */}
                {currentStep === 2 && (
                    <div className="space-y-8">
                        <div className="text-center">
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                                Choose Your Cakes
                            </h2>
                            <p className="text-gray-600">Select one or more cakes (optional)</p>
                            {cdlData.points.cakePoints > 0 && (
                                <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 rounded-full px-4 py-2 mt-4">
                                    <IndianRupee className="w-4 h-4 text-green-600" />
                                    <span className="text-sm text-green-700">Cake Credits: <strong>₹{cdlData.points.cakePoints}</strong></span>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
                            {(cdlData.cakes || []).map((cake: any) => {
                                const isSelected = selectedCakes.some(c => c.id === cake.id);
                                const imageUrl = cake.imageUrl || (cake.images ? JSON.parse(cake.images)[0] : '');

                                return (
                                    <div
                                        key={cake.id}
                                        onClick={() => handleCakeToggle(cake)}
                                        className="cursor-pointer group"
                                    >
                                        <div className={`relative rounded-3xl p-6 md:p-8 transition-all duration-300 ${
                                            isSelected ? "bg-purple-100 shadow-xl" : "bg-gray-50 hover:bg-purple-50 hover:shadow-lg"
                                        }`}>
                                            <div className="aspect-square flex items-center justify-center">
                                                {imageUrl ? (
                                                    <img
                                                        src={imageUrl}
                                                        alt={cake.name}
                                                        className="w-full h-full object-cover rounded-2xl"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = 'https://via.placeholder.com/300x300/EDE9FE/7C3AED?text=Cake';
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-purple-200 rounded-2xl flex items-center justify-center text-6xl">
                                                        🎂
                                                    </div>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <div className="bg-white rounded-full p-4 shadow-2xl border-4 border-purple-500">
                                                        <Check className="w-10 h-10 md:w-12 md:h-12 text-purple-600" />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="text-center mt-4 text-base md:text-lg font-semibold text-gray-800">
                                            {cake.name}
                                        </h3>
                                        <p className="text-center text-sm text-gray-500 mt-1 flex items-center justify-center gap-1">
                                            <IndianRupee className="w-3 h-3" />
                                            {cake.price}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 justify-between max-w-2xl mx-auto">
                            <Button
                                onClick={() => setCurrentStep(1)}
                                variant="outline"
                                className="border-2 border-gray-300 h-14 px-8 text-base"
                            >
                                <ChevronLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                            <Button
                                onClick={() => setCurrentStep(3)}
                                className="bg-purple-600 hover:bg-purple-700 text-white h-14 px-8 text-base"
                            >
                                Continue <ChevronRight className="w-4 h-4 ml-2" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Step 3: Decorations */}
                {currentStep === 3 && (
                    <div className="space-y-8">
                        <div className="text-center">
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                                Choose Your Decorations
                            </h2>
                            <p className="text-gray-600">Select decorations to enhance your celebration</p>
                            {cdlData.points.decorationPoints > 0 && (
                                <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 rounded-full px-4 py-2 mt-4">
                                    <IndianRupee className="w-4 h-4 text-green-600" />
                                    <span className="text-sm text-green-700">Decoration Credits: <strong>₹{cdlData.points.decorationPoints}</strong></span>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
                            {(cdlData.decorations || []).map((deco: any) => {
                                const isSelected = selectedDecorations.some(d => d.id === deco.id);
                                let imageUrl = '';
                                if (deco.imageUrl) {
                                    imageUrl = deco.imageUrl;
                                } else if (deco.images) {
                                    try {
                                        const imagesArray = JSON.parse(deco.images);
                                        imageUrl = imagesArray[0] || '';
                                    } catch {
                                        imageUrl = '';
                                    }
                                }

                                const categoryEmoji: any = {
                                    balloons: '🎈',
                                    lights: '💡',
                                    flowers: '🌸',
                                    props: '🎭',
                                    other: '✨'
                                };

                                return (
                                    <div
                                        key={deco.id}
                                        onClick={() => handleDecorationToggle(deco)}
                                        className="cursor-pointer group"
                                    >
                                        <div className={`relative rounded-3xl p-6 md:p-8 transition-all duration-300 ${
                                            isSelected ? "bg-purple-100 shadow-xl" : "bg-gray-50 hover:bg-purple-50 hover:shadow-lg"
                                        }`}>
                                            <div className="aspect-square flex items-center justify-center">
                                                {imageUrl ? (
                                                    <img
                                                        src={imageUrl}
                                                        alt={deco.name}
                                                        className="w-full h-full object-cover rounded-2xl"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.innerHTML = `<div class="w-full h-full bg-purple-200 rounded-2xl flex items-center justify-center text-6xl">${categoryEmoji[deco.category] || '✨'}</div>`;
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-purple-200 rounded-2xl flex items-center justify-center text-5xl md:text-6xl">
                                                        {categoryEmoji[deco.category] || '✨'}
                                                    </div>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <div className="bg-white rounded-full p-4 shadow-2xl border-4 border-purple-500">
                                                        <Check className="w-10 h-10 md:w-12 md:h-12 text-purple-600" />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="text-center mt-4 text-base md:text-lg font-semibold text-gray-800">
                                            {deco.name}
                                        </h3>
                                        <p className="text-center text-sm text-gray-500 mt-1 flex items-center justify-center gap-1">
                                            <IndianRupee className="w-3 h-3" />
                                            {deco.price}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Custom Requests */}
                        <Card className="max-w-2xl mx-auto border-gray-200 shadow-md">
                            <CardContent className="p-6">
                                <Label className="text-gray-900 font-semibold mb-3 block">
                                    Any special requests? (Optional)
                                </Label>
                                <textarea
                                    value={customRequests}
                                    onChange={(e) => setCustomRequests(e.target.value)}
                                    className="w-full p-4 border-2 border-gray-200 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 rounded-xl resize-none"
                                    rows={3}
                                    placeholder="Example: Extra balloons, specific colors..."
                                />
                            </CardContent>
                        </Card>

                        <div className="flex flex-col sm:flex-row gap-3 justify-between max-w-2xl mx-auto">
                            <Button
                                onClick={() => setCurrentStep(2)}
                                variant="outline"
                                className="border-2 border-gray-300 h-14 px-8"
                            >
                                <ChevronLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                            <Button
                                onClick={() => setCurrentStep(4)}
                                className="bg-purple-600 hover:bg-purple-700 text-white h-14 px-8"
                            >
                                Continue <ChevronRight className="w-4 h-4 ml-2" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Step 4: Review & Submit */}
                {currentStep === 4 && (
                    <div className="space-y-6">
                        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 text-center">
                            Review Your Selection
                        </h2>

                        <Card className="max-w-2xl mx-auto border-gray-200 shadow-xl">
                            <CardContent className="p-6 md:p-8">
                                {/* Order Summary */}
                                <div className="space-y-4 mb-8">
                                    <h3 className="font-bold text-lg text-gray-900 border-b pb-2">Your Order</h3>
                                    
                                    {selectedTheme && (
                                        <div className="flex items-center gap-4 p-4 bg-purple-50 rounded-xl">
                                            <div className="w-16 h-16 bg-purple-200 rounded-lg flex items-center justify-center text-2xl">
                                                🎭
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{selectedTheme.name}</p>
                                                <p className="text-sm text-gray-600">For {specialPersonName}</p>
                                            </div>
                                            <p className="font-bold text-gray-900">₹{selectedTheme.price}</p>
                                        </div>
                                    )}

                                    {selectedCakes.map(cake => (
                                        <div key={cake.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                                            <div className="w-16 h-16 bg-amber-200 rounded-lg flex items-center justify-center text-2xl">
                                                🎂
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{cake.name}</p>
                                            </div>
                                            <p className="font-bold text-gray-900">₹{cake.price}</p>
                                        </div>
                                    ))}

                                    {selectedDecorations.map(deco => (
                                        <div key={deco.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                                            <div className="w-16 h-16 bg-pink-200 rounded-lg flex items-center justify-center text-2xl">
                                                🎈
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{deco.name}</p>
                                            </div>
                                            <p className="font-bold text-gray-900">₹{deco.price}</p>
                                        </div>
                                    ))}
                                </div>

                                {/* Pricing Breakdown */}
                                <div className="bg-gray-50 rounded-2xl p-6 space-y-3 mb-8">
                                    <div className="flex justify-between text-gray-700">
                                        <span>Subtotal</span>
                                        <span className="font-semibold">₹{totals.subtotal}</span>
                                    </div>
                                    {totals.totalPointsUsed > 0 && (
                                        <div className="flex justify-between text-green-600">
                                            <span>Credits Applied</span>
                                            <span className="font-semibold">-₹{totals.totalPointsUsed}</span>
                                        </div>
                                    )}
                                    <div className="border-t-2 border-gray-200 pt-3 flex justify-between text-xl font-bold text-gray-900">
                                        <span>End Subtotal</span>
                                        <span className="text-purple-600">₹{totals.finalAmount}</span>
                                    </div>
                                </div>

                                {/* Customer Details */}
                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="customerName" className="text-gray-900 font-semibold mb-2 block">
                                            Your Name *
                                        </Label>
                                        <Input
                                            id="customerName"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            className="h-12 border-2 border-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                                            placeholder="Enter your name"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="customerPhone" className="text-gray-900 font-semibold mb-2 block">
                                            Phone Number *
                                        </Label>
                                        <Input
                                            id="customerPhone"
                                            type="tel"
                                            value={customerPhone}
                                            onChange={(e) => setCustomerPhone(e.target.value)}
                                            className="h-12 border-2 border-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                                            placeholder="Enter your phone number"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3 mt-8">
                                    <Button
                                        onClick={() => setCurrentStep(3)}
                                        variant="outline"
                                        className="border-2 border-gray-300 h-14 px-8"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                    </Button>
                                    <Button
                                        onClick={() => submitMutation.mutate()}
                                        disabled={submitMutation.isPending || !customerName || !customerPhone}
                                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white h-14 px-8 text-lg disabled:opacity-50"
                                    >
                                        {submitMutation.isPending ? "Submitting..." : totals.finalAmount > 0 ? "Submit & Pay" : "Submit"}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Step 5: Success */}
                {currentStep === 5 && (
                    <Card className="max-w-2xl mx-auto border-gray-200 shadow-2xl">
                        <CardContent className="p-8 md:p-12 text-center">
                            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <CheckCircle className="w-16 h-16 text-green-600" />
                            </div>
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                                All Set! 🎉
                            </h2>
                            <p className="text-gray-600 text-lg mb-6">
                                Your preferences for <strong>{specialPersonName}</strong> have been saved!
                            </p>
                            <p className="text-gray-700 mb-8">
                                Event Date: <strong className="text-purple-600">
                                    {new Date(cdlData.booking.bookingDate).toLocaleDateString('en-IN', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </strong>
                            </p>

                            {totals.finalAmount > 0 ? (
                                <div className="bg-purple-50 rounded-2xl p-6 border-2 border-purple-200">
                                    <p className="text-gray-700 mb-2">Amount to Pay</p>
                                    <div className="flex items-center justify-center gap-2">
                                        <IndianRupee className="w-8 h-8 text-purple-600" />
                                        <span className="text-5xl font-bold text-purple-600">{totals.finalAmount}</span>
                                    </div>
                                    <p className="text-sm text-gray-600 mt-3">Please complete payment at the venue</p>
                                </div>
                            ) : (
                                <div className="bg-green-50 rounded-2xl p-6 border-2 border-green-200">
                                    <p className="text-green-700 font-semibold text-xl">
                                        ✨ Everything covered with your credits! ✨
                                    </p>
                                    <p className="text-gray-600 text-sm mt-2">No payment needed</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
