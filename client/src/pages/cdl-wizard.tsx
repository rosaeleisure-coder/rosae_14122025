/**
 * CDL Public Wizard - Customer Facing Page (Redesigned)
 * Clean white background with dynamic bill summary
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
import { Separator } from "@/components/ui/separator";
import { ChevronLeft, ChevronRight, Check, IndianRupee, CheckCircle, Plus, Minus, X, ShoppingCart, Sparkles } from "lucide-react";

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

    const updateCakeQuantity = (cakeId: string, delta: number) => {
        setSelectedCakes(prev => prev.map(cake => 
            cake.id === cakeId 
                ? { ...cake, quantity: Math.max(1, (cake.quantity || 1) + delta) }
                : cake
        ));
    };

    const handleDecorationToggle = (deco: any) => {
        const existing = selectedDecorations.find(d => d.id === deco.id);
        if (existing) {
            setSelectedDecorations(selectedDecorations.filter(d => d.id !== deco.id));
        } else {
            setSelectedDecorations([...selectedDecorations, { ...deco, quantity: 1 }]);
        }
    };

    const updateDecorationQuantity = (decoId: string, delta: number) => {
        setSelectedDecorations(prev => prev.map(deco => 
            deco.id === decoId 
                ? { ...deco, quantity: Math.max(1, (deco.quantity || 1) + delta) }
                : deco
        ));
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

    // Categorize cakes into Normal and Premium
    const normalCakes = (cdlData?.cakes || []).filter((cake: any) => cake.price <= 500);
    const premiumCakes = (cdlData?.cakes || []).filter((cake: any) => cake.price > 500);

    if (isLoading || !token) {
        return (
            <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mb-4 mx-auto" />
                    <p className="text-gray-600">Loading your experience...</p>
                </div>
            </div>
        );
    }

    if (!cdlData) {
        return (
            <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center p-4">
                <Card className="max-w-md border-gray-200">
                    <CardContent className="p-8 text-center">
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h2>
                        <p className="text-gray-600">This link is invalid or has expired.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FFF8F0]">
            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Content Area */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Header */}
                        <div className="bg-white rounded-2xl shadow-sm p-6">
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                ROSAE Theatre
                            </h1>
                            <p className="text-gray-600">Customize Your Perfect Experience</p>
                        </div>

                        {/* Step Content */}
                        {currentStep === 1 && (
                            <Card className="bg-white rounded-2xl shadow-sm">
                                <CardContent className="p-6">
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Choose Your Occasion</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                        {(cdlData.themes || []).map((theme: any) => (
                                            <div
                                                key={theme.id}
                                                onClick={() => handleThemeSelect(theme)}
                                                className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${
                                                    selectedTheme?.id === theme.id
                                                        ? "border-orange-500 bg-orange-50"
                                                        : "border-gray-200 hover:border-orange-300"
                                                }`}
                                            >
                                                <div className="aspect-square mb-3 overflow-hidden rounded-lg">
                                                    <img
                                                        src={theme.imageUrl}
                                                        alt={theme.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <h3 className="font-semibold text-gray-900 text-center">{theme.name}</h3>
                                                {selectedTheme?.id === theme.id && (
                                                    <div className="mt-2 flex justify-center">
                                                        <Badge className="bg-orange-500">
                                                            <Check className="w-3 h-3 mr-1" /> Selected
                                                        </Badge>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {selectedTheme && (
                                        <div className="mt-6 animate-in fade-in slide-in-from-bottom duration-500">
                                            <Label className="text-gray-900 font-semibold mb-2 block">
                                                Name of the special person *
                                            </Label>
                                            <Input
                                                value={specialPersonName}
                                                onChange={(e) => setSpecialPersonName(e.target.value)}
                                                placeholder="Enter their name"
                                                className="h-12 border-gray-300"
                                            />
                                            <Button
                                                onClick={() => setCurrentStep(2)}
                                                disabled={!specialPersonName.trim()}
                                                className="w-full mt-4 bg-orange-500 hover:bg-orange-600 h-12"
                                            >
                                                Continue <ChevronRight className="w-5 h-5 ml-2" />
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {currentStep === 2 && (
                            <Card className="bg-white rounded-2xl shadow-sm">
                                <CardContent className="p-6">
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Choose Your Cakes</h2>

                                    {/* Normal Cakes Section */}
                                    <div className="mb-8">
                                        <h3 className="text-xl font-semibold text-gray-800 mb-4">Normal Cakes</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                            {normalCakes.map((cake: any) => {
                                                const isSelected = selectedCakes.some(c => c.id === cake.id);
                                                const imageUrl = cake.imageUrl || (cake.images ? JSON.parse(cake.images)[0] : '');

                                                return (
                                                    <div
                                                        key={cake.id}
                                                        onClick={() => handleCakeToggle(cake)}
                                                        className={`cursor-pointer rounded-xl border-2 p-3 transition-all ${
                                                            isSelected ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-orange-300"
                                                        }`}
                                                    >
                                                        <div className="aspect-square mb-2 overflow-hidden rounded-lg">
                                                            {imageUrl ? (
                                                                <img src={imageUrl} alt={cake.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <div className="w-full h-full bg-orange-100 flex items-center justify-center text-4xl">🎂</div>
                                                            )}
                                                        </div>
                                                        <h4 className="font-semibold text-gray-900 text-sm">{cake.name}</h4>
                                                        <p className="text-orange-600 font-bold text-sm flex items-center">
                                                            <IndianRupee className="w-3 h-3" />{cake.price}
                                                        </p>
                                                        {isSelected && (
                                                            <Badge className="bg-orange-500 mt-2 w-full justify-center">
                                                                <Check className="w-3 h-3 mr-1" /> Added
                                                            </Badge>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Premium Cakes Section */}
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-800 mb-4">Premium Cakes</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                            {premiumCakes.map((cake: any) => {
                                                const isSelected = selectedCakes.some(c => c.id === cake.id);
                                                const imageUrl = cake.imageUrl || (cake.images ? JSON.parse(cake.images)[0] : '');

                                                return (
                                                    <div
                                                        key={cake.id}
                                                        onClick={() => handleCakeToggle(cake)}
                                                        className={`cursor-pointer rounded-xl border-2 p-3 transition-all ${
                                                            isSelected ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-orange-300"
                                                        }`}
                                                    >
                                                        <div className="aspect-square mb-2 overflow-hidden rounded-lg relative">
                                                            {imageUrl ? (
                                                                <img src={imageUrl} alt={cake.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <div className="w-full h-full bg-orange-100 flex items-center justify-center text-4xl">🎂</div>
                                                            )}
                                                            <Badge className="absolute top-2 right-2 bg-purple-600">Premium</Badge>
                                                        </div>
                                                        <h4 className="font-semibold text-gray-900 text-sm">{cake.name}</h4>
                                                        <p className="text-orange-600 font-bold text-sm flex items-center">
                                                            <IndianRupee className="w-3 h-3" />{cake.price}
                                                        </p>
                                                        {isSelected && (
                                                            <Badge className="bg-orange-500 mt-2 w-full justify-center">
                                                                <Check className="w-3 h-3 mr-1" /> Added
                                                            </Badge>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="flex gap-3 mt-6">
                                        <Button onClick={() => setCurrentStep(1)} variant="outline" className="flex-1">
                                            <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                        </Button>
                                        <Button onClick={() => setCurrentStep(3)} className="flex-1 bg-orange-500 hover:bg-orange-600">
                                            Continue <ChevronRight className="w-4 h-4 ml-2" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {currentStep === 3 && (
                            <Card className="bg-white rounded-2xl shadow-sm">
                                <CardContent className="p-6">
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Choose Decorations</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                        {(cdlData.decorations || []).map((deco: any) => {
                                            const isSelected = selectedDecorations.some(d => d.id === deco.id);
                                            let imageUrl = deco.imageUrl || '';
                                            if (!imageUrl && deco.images) {
                                                try {
                                                    imageUrl = JSON.parse(deco.images)[0] || '';
                                                } catch {}
                                            }

                                            return (
                                                <div
                                                    key={deco.id}
                                                    onClick={() => handleDecorationToggle(deco)}
                                                    className={`cursor-pointer rounded-xl border-2 p-3 transition-all ${
                                                        isSelected ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-orange-300"
                                                    }`}
                                                >
                                                    <div className="aspect-square mb-2 overflow-hidden rounded-lg">
                                                        {imageUrl ? (
                                                            <img src={imageUrl} alt={deco.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full bg-orange-100 flex items-center justify-center text-4xl">✨</div>
                                                        )}
                                                    </div>
                                                    <h4 className="font-semibold text-gray-900 text-sm">{deco.name}</h4>
                                                    <p className="text-orange-600 font-bold text-sm flex items-center">
                                                        <IndianRupee className="w-3 h-3" />{deco.price}
                                                    </p>
                                                    {isSelected && (
                                                        <Badge className="bg-orange-500 mt-2 w-full justify-center">
                                                            <Check className="w-3 h-3 mr-1" /> Added
                                                        </Badge>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-6">
                                        <Label className="text-gray-900 font-semibold mb-2 block">Special Requests (Optional)</Label>
                                        <textarea
                                            value={customRequests}
                                            onChange={(e) => setCustomRequests(e.target.value)}
                                            className="w-full p-3 border-2 border-gray-300 rounded-lg resize-none"
                                            rows={3}
                                            placeholder="Any special requests?"
                                        />
                                    </div>

                                    <div className="flex gap-3 mt-6">
                                        <Button onClick={() => setCurrentStep(2)} variant="outline" className="flex-1">
                                            <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                        </Button>
                                        <Button onClick={() => setCurrentStep(4)} className="flex-1 bg-orange-500 hover:bg-orange-600">
                                            Continue <ChevronRight className="w-4 h-4 ml-2" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {currentStep === 4 && (
                            <Card className="bg-white rounded-2xl shadow-sm">
                                <CardContent className="p-6">
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Contact Details</h2>
                                    <div className="space-y-4">
                                        <div>
                                            <Label>Your Name *</Label>
                                            <Input
                                                value={customerName}
                                                onChange={(e) => setCustomerName(e.target.value)}
                                                className="h-12 mt-2"
                                                placeholder="Enter your name"
                                            />
                                        </div>
                                        <div>
                                            <Label>Phone Number *</Label>
                                            <Input
                                                type="tel"
                                                value={customerPhone}
                                                onChange={(e) => setCustomerPhone(e.target.value)}
                                                className="h-12 mt-2"
                                                placeholder="Enter phone number"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex gap-3 mt-6">
                                        <Button onClick={() => setCurrentStep(3)} variant="outline" className="flex-1">
                                            <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                        </Button>
                                        <Button
                                            onClick={() => submitMutation.mutate()}
                                            disabled={submitMutation.isPending || !customerName || !customerPhone}
                                            className="flex-1 bg-orange-500 hover:bg-orange-600"
                                        >
                                            {submitMutation.isPending ? "Submitting..." : "Submit Order"}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {currentStep === 5 && (
                            <Card className="bg-white rounded-2xl shadow-sm">
                                <CardContent className="p-8 text-center">
                                    <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
                                    <h2 className="text-3xl font-bold text-gray-900 mb-2">All Set! 🎉</h2>
                                    <p className="text-gray-600 mb-4">
                                        Your preferences for <strong>{specialPersonName}</strong> have been saved!
                                    </p>
                                    <p className="text-gray-700">
                                        Event Date: <strong className="text-orange-600">
                                            {new Date(cdlData.booking.bookingDate).toLocaleDateString('en-IN', {
                                                weekday: 'long',
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </strong>
                                    </p>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Bill Summary Sidebar - Sticky */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-8">
                            <Card className="bg-white rounded-2xl shadow-lg">
                                <CardContent className="p-6">
                                    <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                                        <ShoppingCart className="w-5 h-5 mr-2" />
                                        Bill Summary
                                    </h3>

                                    <div className="space-y-3 mb-4">
                                        {selectedTheme && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-600">Theme: {selectedTheme.name}</span>
                                                <span className="font-semibold">₹{selectedTheme.price}</span>
                                            </div>
                                        )}

                                        {selectedCakes.map((cake) => (
                                            <div key={cake.id} className="space-y-1">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-600">{cake.name} x {cake.quantity}</span>
                                                    <span className="font-semibold">₹{cake.price * cake.quantity}</span>
                                                </div>
                                                {currentStep === 2 && (
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-6 w-6 p-0"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                updateCakeQuantity(cake.id, -1);
                                                            }}
                                                        >
                                                            <Minus className="w-3 h-3" />
                                                        </Button>
                                                        <span className="text-xs font-semibold w-6 text-center">{cake.quantity}</span>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-6 w-6 p-0"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                updateCakeQuantity(cake.id, 1);
                                                            }}
                                                        >
                                                            <Plus className="w-3 h-3" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-6 w-6 p-0 text-red-500"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCakeToggle(cake);
                                                            }}
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}

                                        {selectedDecorations.map((deco) => (
                                            <div key={deco.id} className="space-y-1">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-600">{deco.name} x {deco.quantity}</span>
                                                    <span className="font-semibold">₹{deco.price * deco.quantity}</span>
                                                </div>
                                                {currentStep === 3 && (
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-6 w-6 p-0"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                updateDecorationQuantity(deco.id, -1);
                                                            }}
                                                        >
                                                            <Minus className="w-3 h-3" />
                                                        </Button>
                                                        <span className="text-xs font-semibold w-6 text-center">{deco.quantity}</span>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-6 w-6 p-0"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                updateDecorationQuantity(deco.id, 1);
                                                            }}
                                                        >
                                                            <Plus className="w-3 h-3" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-6 w-6 p-0 text-red-500"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDecorationToggle(deco);
                                                            }}
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {(selectedTheme || selectedCakes.length > 0 || selectedDecorations.length > 0) && (
                                        <>
                                            <Separator className="my-4" />
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-600">Subtotal</span>
                                                    <span className="font-semibold">₹{totals.subtotal}</span>
                                                </div>
                                                {totals.totalPointsUsed > 0 && (
                                                    <div className="flex justify-between text-sm text-green-600">
                                                        <span>Credits Applied</span>
                                                        <span className="font-semibold">-₹{totals.totalPointsUsed}</span>
                                                    </div>
                                                )}
                                                <Separator className="my-2" />
                                                <div className="flex justify-between text-lg font-bold">
                                                    <span>End Subtotal</span>
                                                    <span className="text-orange-600">₹{totals.finalAmount}</span>
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    {cdlData.points.totalPoints > 0 && (
                                        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                                            <p className="text-xs text-green-700 font-medium mb-1">Available Credits</p>
                                            <p className="text-green-600 font-bold text-lg">₹{cdlData.points.totalPoints}</p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}