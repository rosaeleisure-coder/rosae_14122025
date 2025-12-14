/**
 * CDL Public Wizard - Customer Facing Page
 * 
 * Multi-step wizard for customers to:
 * 1. Select Theme
 * 2. Select Cakes
 * 3. Select Decorations
 * 4. Review & Submit
 * 5. Payment/Confirmation
 */

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, Check, Gift, Cake, Palette, Sparkles, IndianRupee, CheckCircle, User } from "lucide-react";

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
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

    // Get token from URL
    useEffect(() => {
        // First check query parameters
        const params = new URLSearchParams(window.location.search);
        let urlToken = params.get("token");

        // If token is not in query params, try to extract from path
        if (!urlToken) {
            const pathParts = window.location.pathname.split("/cdl/");
            if (pathParts.length > 1 && pathParts[1]) {
                urlToken = pathParts[1];
            }
        }

        if (urlToken) {
            // Clean the token (remove any trailing slashes or query params)
            const cleanToken = urlToken.split("?")[0].split("/")[0].trim();
            setToken(cleanToken);
            console.log("CDL Token extracted:", cleanToken);
        } else {
            toast({
                title: "CDL Link Error",
                description: "This link appears to be invalid or incomplete. Please check that you've copied the entire link.",
                variant: "destructive",
            });
        }
    }, []);

    // Load CDL data
    const { data: cdlData, isLoading, error: cdlError } = useQuery({
        queryKey: ["/api/cdl/public", token],
        queryFn: async () => {
            console.log("Fetching CDL data for token:", token);
            const response = await fetch(`/api/cdl/public/${token}`);
            if (!response.ok) {
                const error = await response.json();
                console.error("CDL data fetch error:", error);
                throw new Error(error.error || "Failed to load CDL data");
            }
            const data = await response.json();
            console.log("CDL data fetched successfully:", data);
            return data;
        },
        enabled: !!token,
        retry: 3,
        retryDelay: 1000,
    });

    // Show error toast if CDL data fetch fails
    useEffect(() => {
        if (cdlError) {
            console.error("CDL data fetch error:", cdlError);
            toast({
                title: "CDL Link Error",
                description: "There was a problem loading your CDL link. Please try again or contact support.",
                variant: "destructive",
            });
        }
    }, [cdlError]);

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
                    couponCode,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to submit");
            }

            return await response.json();
        },
        onSuccess: (data) => {
            setCurrentStep(5);
            toast({
                title: "Success!",
                description: data.message,
            });
        },
        onError: (error: Error) => {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive",
            });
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

        const themePointsUsed = Math.min(themeTotal, cdlData?.points?.themePoints || 0);
        const cakePointsUsed = Math.min(cakesTotal, cdlData?.points?.cakePoints || 0);
        const decorationPointsUsed = Math.min(decorationsTotal, cdlData?.points?.decorationPoints || 0);

        const totalPointsUsed = themePointsUsed + cakePointsUsed + decorationPointsUsed;
        const afterPoints = subtotal - totalPointsUsed;
        const couponDiscount = appliedCoupon?.discountAmount || 0;
        const finalAmount = Math.max(0, afterPoints - couponDiscount);

        return {
            subtotal,
            themePointsUsed,
            cakePointsUsed,
            decorationPointsUsed,
            totalPointsUsed,
            couponDiscount,
            finalAmount,
        };
    };

    const totals = calculateTotals();
    const progress = (currentStep / 5) * 100;

    if (isLoading) {
        return (
            <div className="min-h-screen bg-rosae-black flex items-center justify-center">
                <div className="text-white text-xl">Loading...</div>
            </div>
        );
    }

    if (!cdlData) {
        return (
            <div className="min-h-screen bg-rosae-black flex items-center justify-center">
                <Card className="bg-rosae-dark-gray border-gray-600 max-w-md">
                    <CardContent className="p-8 text-center">
                        <h2 className="text-white text-2xl font-bold mb-4">Invalid Link</h2>
                        <p className="text-gray-400">This CDL link is invalid or has expired.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-800 py-8 px-4">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-rosae-red/10 border-2 border-rosae-red/30 mb-4">
                        <Gift className="w-10 h-10 text-rosae-red" />
                    </div>
                    <h1 className="text-5xl font-bold bg-gradient-to-r from-rosae-red to-pink-500 bg-clip-text text-transparent mb-3">
                        ROSAE Theatre
                    </h1>
                    <p className="text-gray-400 text-lg">Customize Your Perfect Experience</p>
                    <div className="mt-4 inline-flex items-center gap-2 bg-rosae-red/10 border border-rosae-red/30 rounded-full px-6 py-2">
                        <IndianRupee className="w-4 h-4 text-rosae-red" />
                        <span className="text-rosae-red font-semibold">
                            {cdlData.points.totalPoints} Credits Available
                        </span>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-10">
                    <div className="relative">
                        <Progress value={progress} className="h-3 bg-neutral-800" />
                    </div>
                    <div className="flex justify-between mt-4 text-sm">
                        <div className={`flex flex-col items-center transition-all ${currentStep >= 1 ? "text-rosae-red scale-110" : "text-gray-500"}`}>
                            <Palette className="w-5 h-5 mb-1" />
                            <span className="font-medium">Theme</span>
                        </div>
                        <div className={`flex flex-col items-center transition-all ${currentStep >= 2 ? "text-rosae-red scale-110" : "text-gray-500"}`}>
                            <Cake className="w-5 h-5 mb-1" />
                            <span className="font-medium">Cakes</span>
                        </div>
                        <div className={`flex flex-col items-center transition-all ${currentStep >= 3 ? "text-rosae-red scale-110" : "text-gray-500"}`}>
                            <Sparkles className="w-5 h-5 mb-1" />
                            <span className="font-medium">Decorations</span>
                        </div>
                        <div className={`flex flex-col items-center transition-all ${currentStep >= 4 ? "text-rosae-red scale-110" : "text-gray-500"}`}>
                            <CheckCircle className="w-5 h-5 mb-1" />
                            <span className="font-medium">Review</span>
                        </div>
                        <div className={`flex flex-col items-center transition-all ${currentStep >= 5 ? "text-rosae-red scale-110" : "text-gray-500"}`}>
                            <Check className="w-5 h-5 mb-1" />
                            <span className="font-medium">Done</span>
                        </div>
                    </div>
                </div>

                {/* Step 1: Theme Selection */}
                {currentStep === 1 && (
                    <Card className="bg-neutral-900/50 border-neutral-700/50 backdrop-blur-sm shadow-2xl">
                        <CardHeader className="border-b border-neutral-700/50 pb-6">
                            <CardTitle className="text-white flex items-center gap-3 text-2xl">
                                <div className="p-2 bg-rosae-red/10 rounded-lg">
                                    <Palette className="w-6 h-6 text-rosae-red" />
                                </div>
                                Select Your Theme
                            </CardTitle>
                            <p className="text-gray-400 text-sm mt-2 flex items-center gap-2">
                                <IndianRupee className="w-4 h-4" />
                                Available Theme Credits: <span className="text-rosae-red font-semibold">₹{cdlData.points.themePoints}</span>
                            </p>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {(cdlData.themes || []).map((theme: any) => (
                                    <div
                                        key={theme.id}
                                        onClick={() => handleThemeSelect(theme)}
                                        className={`group cursor-pointer rounded-xl border-2 p-5 transition-all duration-300 hover:scale-105 ${selectedTheme?.id === theme.id
                                            ? "border-rosae-red bg-gradient-to-br from-rosae-red/20 to-pink-500/10 shadow-lg shadow-rosae-red/20"
                                            : "border-neutral-700 bg-neutral-800/50 hover:border-neutral-600 hover:bg-neutral-800"
                                            }`}
                                    >
                                        {theme.imageUrl && (
                                            <div className="mb-4 relative overflow-hidden rounded-lg">
                                                <img
                                                    src={theme.imageUrl}
                                                    alt={theme.name}
                                                    className="w-full h-40 object-cover transition-transform duration-300 group-hover:scale-110"
                                                    onError={(e) => {
                                                        e.currentTarget.onerror = null;
                                                        e.currentTarget.src = 'https://via.placeholder.com/400x250?text=No+Image';
                                                    }}
                                                />
                                                {selectedTheme?.id === theme.id && (
                                                    <div className="absolute top-2 right-2">
                                                        <div className="bg-rosae-red rounded-full p-1">
                                                            <Check className="w-4 h-4 text-white" />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        <h3 className="text-white font-bold text-lg mb-2">{theme.name}</h3>
                                        <p className="text-gray-400 text-sm mb-4 line-clamp-2">{theme.description}</p>
                                        <div className="flex justify-between items-center pt-3 border-t border-neutral-700">
                                            <span className="text-rosae-red font-bold text-lg flex items-center gap-1">
                                                <IndianRupee className="w-4 h-4" />
                                                {theme.price}
                                            </span>
                                            {selectedTheme?.id === theme.id && (
                                                <Badge className="bg-rosae-red hover:bg-rosae-red text-white">
                                                    <Check className="w-3 h-3 mr-1" /> Selected
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-8 flex justify-end">
                                <Button
                                    onClick={() => setCurrentStep(2)}
                                    className="bg-gradient-to-r from-rosae-red to-pink-600 hover:from-rosae-dark-red hover:to-pink-700 text-white px-8 py-6 text-lg shadow-lg"
                                >
                                    Continue <ChevronRight className="w-5 h-5 ml-2" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Step 2: Cake Selection */}
                {currentStep === 2 && (
                    <Card className="bg-rosae-dark-gray border-gray-600">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Cake className="w-6 h-6 text-rosae-red" />
                                Select Your Cakes
                            </CardTitle>
                            <p className="text-gray-400 text-sm">Available Cake Points: ₹{cdlData.points.cakePoints}</p>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {(cdlData.cakes || []).map((cake: any) => {
                                    const isSelected = selectedCakes.some(c => c.id === cake.id);
                                    return (
                                        <div
                                            key={cake.id}
                                            onClick={() => handleCakeToggle(cake)}
                                            className={`cursor-pointer rounded-lg border-2 p-4 transition-all ${isSelected
                                                ? "border-rosae-red bg-rosae-red/10"
                                                : "border-gray-600 bg-gray-800 hover:border-gray-500"
                                                }`}
                                        >
                                            {cake.imageUrl && (
                                                <div className="mb-3">
                                                    <img
                                                        src={cake.imageUrl}
                                                        alt={cake.name}
                                                        className="w-full h-32 object-cover rounded-lg border border-gray-600 mb-2"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = 'https://via.placeholder.com/400x250?text=No+Image';
                                                        }}
                                                    />
                                                </div>
                                            )}
                                            <h3 className="text-white font-semibold mb-2">{cake.name}</h3>
                                            <p className="text-gray-400 text-sm mb-3 line-clamp-2">{cake.description}</p>
                                            <div className="flex justify-between items-center">
                                                <span className="text-rosae-red font-bold">₹{cake.price}</span>
                                                {isSelected && <Check className="w-5 h-5 text-rosae-red" />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="mt-6 flex justify-between">
                                <Button
                                    onClick={() => setCurrentStep(1)}
                                    variant="outline"
                                    className="border-gray-600"
                                >
                                    <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                </Button>
                                <Button
                                    onClick={() => setCurrentStep(3)}
                                    className="bg-rosae-red hover:bg-rosae-dark-red"
                                >
                                    Next <ChevronRight className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Step 3: Decorations Selection */}
                {currentStep === 3 && (
                    <Card className="bg-rosae-dark-gray border-gray-600">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Sparkles className="w-6 h-6 text-rosae-red" />
                                Select Your Decorations
                            </CardTitle>
                            <p className="text-gray-400 text-sm">Available Decoration Points: ₹{cdlData.points.decorationPoints}</p>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {(cdlData.decorations || []).map((deco: any) => {
                                    const isSelected = selectedDecorations.some(d => d.id === deco.id);
                                    return (
                                        <div
                                            key={deco.id}
                                            onClick={() => handleDecorationToggle(deco)}
                                            className={`cursor-pointer rounded-lg border-2 p-4 transition-all ${isSelected
                                                ? "border-rosae-red bg-rosae-red/10"
                                                : "border-gray-600 bg-gray-800 hover:border-gray-500"
                                                }`}
                                        >
                                            {(deco.imageUrl || deco.images) && (
                                                <div className="mb-3">
                                                    <img
                                                        src={deco.imageUrl || (deco.images ? JSON.parse(deco.images)[0] : '')}
                                                        alt={deco.name}
                                                        className="w-full h-32 object-cover rounded-lg border border-gray-600 mb-2"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = 'https://via.placeholder.com/400x250?text=No+Image';
                                                        }}
                                                    />
                                                </div>
                                            )}
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-white font-semibold">{deco.name}</h3>
                                                <Badge variant="outline" className="text-xs">{deco.category}</Badge>
                                            </div>
                                            <p className="text-gray-400 text-sm mb-3 line-clamp-2">{deco.description}</p>
                                            <div className="flex justify-between items-center">
                                                <span className="text-rosae-red font-bold">₹{deco.price}</span>
                                                {isSelected && <Check className="w-5 h-5 text-rosae-red" />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="mt-6">
                                <Label htmlFor="customRequests" className="text-gray-300">Custom Requests (Optional)</Label>
                                <textarea
                                    id="customRequests"
                                    value={customRequests}
                                    onChange={(e) => setCustomRequests(e.target.value)}
                                    className="w-full mt-2 p-3 bg-gray-800 border border-gray-600 rounded-lg text-white"
                                    rows={3}
                                    placeholder="Any special requests?"
                                />
                            </div>
                            <div className="mt-6 flex justify-between">
                                <Button
                                    onClick={() => setCurrentStep(2)}
                                    variant="outline"
                                    className="border-gray-600"
                                >
                                    <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                </Button>
                                <Button
                                    onClick={() => setCurrentStep(4)}
                                    className="bg-rosae-red hover:bg-rosae-dark-red"
                                >
                                    Next <ChevronRight className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Step 4: Review & Submit */}
                {currentStep === 4 && (
                    <Card className="bg-rosae-dark-gray border-gray-600">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Gift className="w-6 h-6 text-rosae-red" />
                                Review Your Selection
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-6">
                                {/* Summary */}
                                <div className="bg-gray-800 rounded-lg p-4 space-y-3">
                                    {selectedTheme && (
                                        <div className="flex justify-between text-white">
                                            <span>Theme: {selectedTheme.name}</span>
                                            <span>₹{selectedTheme.price}</span>
                                        </div>
                                    )}
                                    {selectedCakes.length > 0 && (
                                        <div>
                                            <div className="text-gray-400 text-sm mb-2">Cakes:</div>
                                            {selectedCakes.map(cake => (
                                                <div key={cake.id} className="flex justify-between text-white ml-4">
                                                    <span>{cake.name}</span>
                                                    <span>₹{cake.price}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {selectedDecorations.length > 0 && (
                                        <div>
                                            <div className="text-gray-400 text-sm mb-2">Decorations:</div>
                                            {selectedDecorations.map(deco => (
                                                <div key={deco.id} className="flex justify-between text-white ml-4">
                                                    <span>{deco.name}</span>
                                                    <span>₹{deco.price}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="border-t border-gray-600 pt-3 space-y-2">
                                        <div className="flex justify-between text-white">
                                            <span>Subtotal</span>
                                            <span>₹{totals.subtotal}</span>
                                        </div>
                                        <div className="flex justify-between text-emerald-400">
                                            <span>Points Used</span>
                                            <span>-₹{totals.totalPointsUsed}</span>
                                        </div>
                                        {totals.couponDiscount > 0 && (
                                            <div className="flex justify-between text-blue-400">
                                                <span>Coupon Discount</span>
                                                <span>-₹{totals.couponDiscount}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between text-rosae-red font-bold text-xl border-t border-gray-600 pt-2">
                                            <span>Total to Pay</span>
                                            <span>₹{totals.finalAmount}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Customer Details */}
                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="customerName" className="text-gray-300">Your Name *</Label>
                                        <Input
                                            id="customerName"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            className="bg-gray-800 border-gray-600 text-white mt-2"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="customerPhone" className="text-gray-300">Phone Number *</Label>
                                        <Input
                                            id="customerPhone"
                                            type="tel"
                                            value={customerPhone}
                                            onChange={(e) => setCustomerPhone(e.target.value)}
                                            className="bg-gray-800 border-gray-600 text-white mt-2"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-between">
                                    <Button
                                        onClick={() => setCurrentStep(3)}
                                        variant="outline"
                                        className="border-gray-600"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-2" /> Back
                                    </Button>
                                    <Button
                                        onClick={() => submitMutation.mutate()}
                                        disabled={submitMutation.isPending || !customerName || !customerPhone}
                                        className="bg-rosae-red hover:bg-rosae-dark-red"
                                    >
                                        {submitMutation.isPending ? "Submitting..." : `Submit${totals.finalAmount > 0 ? " & Pay" : ""}`}
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Step 5: Success */}
                {currentStep === 5 && (
                    <Card className="bg-gradient-to-br from-neutral-900/50 to-rosae-red/5 border-neutral-700/50 backdrop-blur-sm shadow-2xl overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-rosae-red/5 via-transparent to-pink-500/5" />
                        <CardContent className="relative p-12 text-center">
                            <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-4 border-green-500/30 mb-8 animate-pulse">
                                <CheckCircle className="w-20 h-20 text-green-500" />
                            </div>
                            <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent mb-4">
                                All Set! 🎉
                            </h2>
                            <p className="text-gray-300 text-lg mb-3">Your preferences have been saved successfully.</p>
                            <p className="text-gray-400 mb-8 text-lg">
                                We're excited to see you on <span className="text-rosae-red font-semibold">
                                    {new Date(cdlData.booking.bookingDate).toLocaleDateString('en-IN', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </span>!
                            </p>
                            {totals.finalAmount > 0 ? (
                                <div className="bg-gradient-to-br from-neutral-800 to-neutral-900 rounded-2xl p-6 mb-8 border border-neutral-700">
                                    <p className="text-gray-300 mb-3 text-sm uppercase tracking-wide">Amount to Pay</p>
                                    <div className="flex items-center justify-center gap-2 mb-3">
                                        <IndianRupee className="w-8 h-8 text-rosae-red" />
                                        <span className="text-rosae-red font-bold text-5xl">{totals.finalAmount}</span>
                                    </div>
                                    <p className="text-gray-400 text-sm">Please complete payment at the venue</p>
                                </div>
                            ) : (
                                <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-2xl p-6 mb-8 border border-green-500/30">
                                    <p className="text-green-400 font-semibold text-xl">✨ Everything is covered with your credits! ✨</p>
                                    <p className="text-gray-400 text-sm mt-2">No payment needed</p>
                                </div>
                            )}
                            <div className="bg-neutral-800/50 rounded-xl p-4 max-w-md mx-auto">
                                <p className="text-gray-300 text-sm">
                                    💡 <span className="font-semibold">Tip:</span> Save this page or take a screenshot for your reference!
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
