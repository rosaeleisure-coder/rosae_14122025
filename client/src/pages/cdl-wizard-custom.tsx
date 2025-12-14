import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function CDLWizardCustom() {
    const [, navigate] = useLocation();
    const { toast } = useToast();
    const [currentStep, setCurrentStep] = useState(1);
    const [token, setToken] = useState("");

    // Customer selections
    const [selectedTheme, setSelectedTheme] = useState<any>(null);
    const [specialPersonName, setSpecialPersonName] = useState("");
    const [selectedCakes, setSelectedCakes] = useState<any[]>([]); // Multiple cake selection
    const [selectedDecorations, setSelectedDecorations] = useState<any[]>([]);
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customRequests, setCustomRequests] = useState("");

    // UI state
    const [activeCakeTab, setActiveCakeTab] = useState<'normal' | 'premium'>('normal');

    // Modal state
    const [weightModalOpen, setWeightModalOpen] = useState(false);
    const [modalCake, setModalCake] = useState<any>(null);
    const [selectedWeight, setSelectedWeight] = useState<any>(null);

    // Weight options based on cake settings
    const getWeightOptions = (cake: any) => {
        // Only show weight options if explicitly enabled
        if (cake.enableWeightPricing) {
            return [
                { weight: '500gm', price: cake.price500gm || cake.price },
                { weight: '1000gm', price: cake.price1000gm || cake.price }
            ];
        }
        // If weight pricing not enabled, return single option with base price
        return null;
    };

    // Get token from URL
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        let urlToken = params.get("token");

        if (!urlToken) {
            // Check for token in path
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

    // Load CDL data for this token (public endpoint)
    const { data: cdlData, isLoading, isError, error } = useQuery({
        queryKey: ["/api/cdl/public", token],
        queryFn: async () => {
            const response = await fetch(`/api/cdl/public/${token}`);
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || "Failed to load CDL data");
            }
            return await response.json();
        },
        enabled: !!token,
        retry: 2,
    });

    // Submit mutation - use public CDL submit tied to this token
    const submitMutation = useMutation({
        mutationFn: async () => {
            const response = await fetch(`/api/cdl/public/${token}/submit`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    customerName,
                    customerPhone,
                    selectedTheme: selectedTheme ? { id: selectedTheme.id } : null,
                    selectedCakes: selectedCakes.map((c) => ({ id: c.id, quantity: 1, weight: c.weight || null })),
                    selectedDecorations: selectedDecorations.map((d) => ({ id: d.id, quantity: 1 })),
                    customRequests,
                    specialPersonName,
                }),
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || "Failed to submit order");
            }

            return await response.json();
        },
        onSuccess: (data) => {
            setCurrentStep(5);
            toast({ title: "Success!", description: (data as any)?.message || "Your preferences have been saved!" });
        },
        onError: (error: Error) => {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        },
    });

    const nextStep = () => {
        if (currentStep < 4) {
            setCurrentStep(currentStep + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleThemeSelect = (theme: any) => {
        setSelectedTheme(theme);
    };

    const openWeightModal = (cake: any) => {
        // Only open modal if weight pricing is enabled
        if (cake.enableWeightPricing) {
            setModalCake(cake);
            setSelectedWeight(null);
            setWeightModalOpen(true);
        } else {
            // Directly add cake without weight selection
            toggleCakeSelection({
                ...cake,
                weight: null,
                basePrice: cake.price,
                category: cake.category || 'normal'
            });
        }
    };

    const toggleCakeSelection = (cake: any) => {
        const index = selectedCakes.findIndex(c => c.id === cake.id);
        if (index > -1) {
            setSelectedCakes(selectedCakes.filter(c => c.id !== cake.id));
        } else {
            setSelectedCakes([...selectedCakes, cake]);
        }
    };

    const selectWeight = (weight: string, price: number) => {
        setSelectedWeight({ weight, price });
    };

    const confirmCakeSelection = () => {
        if (selectedWeight && modalCake) {
            // CRITICAL: Preserve base price and pricing fields
            toggleCakeSelection({
                ...modalCake,
                weight: selectedWeight.weight,
                // DON'T override price - keep original base price
                basePrice: modalCake.price,  // Store original as basePrice  
                price500gm: modalCake.price500gm || null,
                price1000gm: modalCake.price1000gm || null,
                category: modalCake.category || 'normal'
            });
            setWeightModalOpen(false);
            setSelectedWeight(null);
            setModalCake(null);
        }
    };

    // Force re-render when selectedCakes changes to update totals
    useEffect(() => {
        // This effect ensures the totals recalculate when selectedCakes changes
    }, [selectedCakes]);

    const toggleDecoration = (decoration: any) => {
        const index = selectedDecorations.findIndex(d => d.id === decoration.id);
        if (index > -1) {
            setSelectedDecorations(selectedDecorations.filter(d => d.id !== decoration.id));
        } else {
            setSelectedDecorations([...selectedDecorations, decoration]);
        }
    };

    // Categorize cakes from public API structure
    const allCakes = (cdlData?.cakes || []) as any[];
    const normalCakes = allCakes
        .filter((cake: any) => cake.category !== 'premium')
        .map((cake: any) => {
            try {
                const descObj = JSON.parse(cake.description || "{}");
                if (descObj.enableWeightPricing) {
                    return {
                        ...cake,
                        enableWeightPricing: true,
                        price500gm: descObj.price500gm,
                        price1000gm: descObj.price1000gm,
                        description: descObj.originalDescription || "",
                    };
                }
            } catch { }
            return cake;
        });
    const premiumCakes = allCakes
        .filter((cake: any) => cake.category === 'premium')
        .map((cake: any) => {
            try {
                const descObj = JSON.parse(cake.description || "{}");
                if (descObj.enableWeightPricing) {
                    return {
                        ...cake,
                        enableWeightPricing: true,
                        price500gm: descObj.price500gm,
                        price1000gm: descObj.price1000gm,
                        description: descObj.originalDescription || "",
                    };
                }
            } catch { }
            return cake;
        });
    const themes = (cdlData?.themes || []) as any[];
    const decorations = (cdlData?.decorations || []) as any[];

    // Live points: start from server response and update via SSE if available
    const [livePoints, setLivePoints] = useState(() => ({
        totalPoints: Number(cdlData?.points?.totalPoints || 0),
        themePoints: Number(cdlData?.points?.themePoints || 0),
        cakePoints: Number(cdlData?.points?.cakePoints || 0),
        decorationPoints: Number(cdlData?.points?.decorationPoints || 0),
    }));

    // Keep livePoints in sync when initial data loads
    useEffect(() => {
        if (cdlData?.points) {
            setLivePoints({
                totalPoints: Number(cdlData.points.totalPoints || 0),
                themePoints: Number(cdlData.points.themePoints || 0),
                cakePoints: Number(cdlData.points.cakePoints || 0),
                decorationPoints: Number(cdlData.points.decorationPoints || 0),
            });
        }
    }, [cdlData?.points?.totalPoints]);

    // Subscribe to credits SSE for dynamic updates
    useEffect(() => {
        if (!token) return;
        const es = new EventSource(`/api/cdl/public/${token}/events`);
        const onCredits = (ev: MessageEvent) => {
            try {
                const payload = JSON.parse((ev as any).data || '{}');
                const ac = payload.availableCredits || {};
                if (ac) {
                    setLivePoints({
                        totalPoints: Number(ac.total || 0),
                        themePoints: Number(ac.theme || 0),
                        cakePoints: Number(ac.cake || 0),
                        decorationPoints: Number(ac.decoration || 0),
                    });
                }
            } catch { }
        };
        (es as any).addEventListener && (es as any).addEventListener('credits', onCredits);
        // Fallback generic message event
        es.onmessage = onCredits as any;
        return () => { try { es.close(); } catch { } };
    }, [token]);

    const calculateTotals = () => {
        const themeTotal = 0; // Themes are free

        // Calculate cake total with quantity and weight-based pricing
        const cakeTotal = selectedCakes.reduce((sum, c) => {
            const quantity = c.quantity || 1;
            let itemPrice = c.price || 0;

            // Only apply weight-based pricing if cake has enableWeightPricing AND a weight was selected
            if (c.weight && (c.price500gm != null || c.price1000gm != null)) {
                // For 500gm cakes
                if (c.weight === '500gm' && c.price500gm != null) {
                    itemPrice = c.price500gm;
                }
                // For 1kg/1000gm cakes
                else if ((c.weight === '1kg' || c.weight === '1000gm') && c.price1000gm != null) {
                    itemPrice = c.price1000gm;
                }
            }
            // If no weight or no weight pricing, use base price
            else {
                itemPrice = c.basePrice !== undefined ? c.basePrice : c.price;
            }

            return sum + (itemPrice * quantity);
        }, 0);

        // Calculate decorations total with quantity
        const decorationsTotal = selectedDecorations.reduce((sum, d) => {
            const quantity = d.quantity || 1;
            const price = d.price || d.displayPrice || 0;
            return sum + (price * quantity);
        }, 0);

        const total = themeTotal + cakeTotal + decorationsTotal;

        const themePointsUsed = 0; // No points used for free themes
        const cakePointsUsed = Math.min(cakeTotal, livePoints.cakePoints || 0);
        const decorationPointsUsed = Math.min(decorationsTotal, livePoints.decorationPoints || 0);

        const totalPointsUsed = themePointsUsed + cakePointsUsed + decorationPointsUsed;
        const subtotal = Math.max(0, total - totalPointsUsed);

        return {
            total,
            subtotal,
            themePointsUsed,
            cakePointsUsed,
            decorationPointsUsed,
            totalPointsUsed,
        };
    };

    const totals = calculateTotals();
    const remainingCredits = Math.max(0, (livePoints.totalPoints || 0) - (totals.totalPointsUsed || 0));
    const creditsToApplyNow = Math.min(totals.total, remainingCredits);
    const finalPayable = totals.subtotal;

    if (isLoading || !token) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mb-4 mx-auto" />
                    <p className="text-gray-600">Loading your experience...</p>
                </div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-4">
                <div className="max-w-md bg-white border border-gray-200 rounded-2xl shadow-lg p-8 text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Connection Error</h2>
                    <p className="text-gray-600">Unable to load the page. Please check your connection and try again.</p>
                    <p className="text-sm text-gray-500 mt-2">{(error as any)?.message}</p>
                </div>
            </div>
        );
    }

    if (!cdlData) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-4">
                <div className="max-w-md bg-white border border-gray-200 rounded-2xl shadow-lg p-8 text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h2>
                    <p className="text-gray-600">This link is invalid or has expired.</p>
                </div>
            </div>
        );
    }

    // --- Styles from provided HTML UI (kept as-is but scoped inside component) ---
    const embeddedCSS = `
        /* Basic reset and utilities */
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: white; color: #374151; }
        .container { max-width: 1200px; margin: 0 auto; padding: 1rem; }
        @media (min-width: 640px) { .container { padding: 2rem 1.5rem; } }
        .grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; }
        @media (min-width: 1024px) { .grid { grid-template-columns: 2fr 1fr; } }
        .card { background: white; border-radius: 1rem; box-shadow: 0 6px 10px -1px rgba(0,0,0,0.15), 0 4px 6px -2px rgba(0,0,0,0.1); overflow: hidden; }
        .card-content { padding: 1rem; }
        @media (min-width: 640px) { .card-content { padding: 1.5rem; } }
        .header { text-align: center; margin-bottom: 2rem; }
        .header h1 { font-size: 1.75rem; font-weight: bold; color: #111827; margin-bottom: 0.5rem; }
        @media (min-width: 640px) { .header h1 { font-size: 2.25rem; } }
        .header p { color: #6B7280; font-size: 1rem; }
        @media (min-width: 640px) { .header p { font-size: 1.125rem; } }
        .step-1, .step-2, .step-3, .step-4, .step-5 { display: none; }
        .step-title { font-size: 1.5rem; font-weight: bold; color: #111827; margin-bottom: 1.5rem; }
        @media (min-width: 640px) { .step-title { font-size: 1.875rem; } }
        .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 1rem; }
        @media (max-width: 480px) { .grid-2 { grid-template-columns: 1fr; } }
        .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)); gap: 1rem; }
        @media (max-width: 480px) { .grid-3 { grid-template-columns: 1fr; } }
        .option-card { border: 1px solid #E5E7EB; border-radius: 1rem; padding: 0; cursor: pointer; transition: all 0.3s ease; text-align: center; position: relative; overflow: hidden; background: white; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .option-card:hover { border-color: #F97316; transform: translateY(-4px); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
        .option-card.selected { border-color: #F97316; ring: 2px solid #F97316; }
        .option-content { padding: 1rem; transition: background-color 0.2s; }
        .option-card.selected .option-content { background-color: #FFF7ED; }
        .option-image { width: 100%; height: 180px; object-fit: cover; margin-bottom: 0; }
        @media (min-width: 640px) { .option-image { height: 200px; } }
        .option-title { font-weight: 700; color: #111827; margin-bottom: 0.25rem; }
        .option-price { color: #F97316; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 0.25rem; }
        .badge { display: none; position: absolute; top: 0.5rem; right: 0.5rem; align-items: center; padding: 0.25rem 0.75rem; border-radius: 0.375rem; font-size: 0.75rem; font-weight: 700; background-color: #F97316; color: white; z-index: 10; }
        .badge.is-visible { display: inline-flex; }
        .badge-premium { background-color: #9333EA; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; font-weight: 700; color: #111827; margin-bottom: 0.5rem; }
        .form-input { width: 100%; padding: 0.75rem; border: 2px solid #D1D5DB; border-radius: 0.5rem; font-size: 1rem; background-color: #ffffff !important; color: #111827 !important; }
        .form-input::placeholder { color: #9CA3AF !important; }
        .form-input:focus { outline: none; box-shadow: 0 0 0 3px rgba(249,115,22,0.12); background-color: #ffffff !important; }
        .form-textarea { width: 100%; padding: 0.75rem; border: 2px solid #D1D5DB; border-radius: 0.5rem; font-size: 1rem; resize: vertical; min-height: 100px; background-color: #ffffff !important; color: #111827 !important; }
        .form-textarea::placeholder { color: #9CA3AF !important; }
        .form-textarea:focus { outline: none; box-shadow: 0 0 0 3px rgba(249,115,22,0.12); background-color: #ffffff !important; }
        .button-group { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.5rem; }
        @media (min-width: 640px) { .button-group { flex-direction: row; } }
        .btn { flex: 1; padding: 0.75rem 1.5rem; border: none; border-radius: 0.5rem; font-weight: 700; cursor: pointer; transition: background-color 0.2s; text-align: center; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; }
        .btn-primary { background-color: #F97316; color: white; }
        .btn-primary:hover { background-color: #EA580C; }
        .btn-outline { background-color: white; color: #374151; border: 2px solid #D1D5DB; }
        .btn-outline:hover { background-color: #F9FAFB; }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .sidebar { position: static; top: auto; }
        @media (min-width: 1024px) { .sidebar { position: sticky; top: 2rem; } }
        .sidebar-card { background: white; border-radius: 1rem; box-shadow: 0 10px 15px rgba(0,0,0,0.1); }
        .sidebar-title { font-size: 1.5rem; font-weight: 700; color: #111827; margin-bottom: 1rem; display: block; }
        .bill-summary-total { font-size: 1.75rem; font-weight: 700; color: #F97316; text-align: right; margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 2px solid #E5E7EB; }
        .bill-item { display: flex; justify-content: space-between; margin-bottom: 0.75rem; font-size: 1rem; }
        .bill-label { color: #1F2937; font-weight: 600; }
        .bill-value { font-weight: 600; }
        .bill-total { font-size: 1.25rem; font-weight: 700; color: #F97316; }
        .credits-box { margin-top: 1rem; padding: 0.75rem; background-color: #ECFDF5; border: 1px solid #D1FAE5; border-radius: 0.5rem; }
        .credits-title { font-size: 0.75rem; color: #065F46; font-weight: 700; margin-bottom: 0.25rem; }
        .credits-amount { color: #059669; font-weight: 800; font-size: 1.125rem; }
        .tab-buttons { display: flex; gap: 1rem; margin-bottom: 1.5rem; }
        .tab-btn { padding: 0.5rem 1.5rem; border: none; border-radius: 9999px; font-weight: 600; cursor: pointer; transition: all 0.2s; background-color: #F3F4F6; color: #4B5563; }
        .tab-btn.active { background-color: #4F46E5; color: white; }
        .cake-category { display: none; }
        .cake-category.active { display: block; }
        .sidebar-detail { font-size: 1rem; color: #374151; font-weight: 600; margin-bottom: 0.75rem; padding-bottom: 0.5rem; border-bottom: 1px dashed #D1D5DB; }
        .modal { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: none; justify-content: center; align-items: center; z-index: 1000; padding: 1rem; }
        .modal.active { display: flex; }
        .modal-content { background: white; padding: 1.5rem; border-radius: 1rem; width: 100%; max-width: 400px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); position: relative; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
        .modal-title { font-size: 1.25rem; font-weight: 700; color: #111827; }
        .modal-close { background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #6B7280; }
        .weight-option { display: flex; justify-content: space-between; align-items: center; padding: 1rem; border: 2px solid #E5E7EB; border-radius: 0.75rem; margin-bottom: 0.75rem; cursor: pointer; transition: all 0.2s; }
        .weight-option:hover { border-color: #F97316; }
        .weight-option.selected { border-color: #F97316; background-color: #FFF7ED; }
        .weight-details { font-weight: 600; font-size: 1.1rem; color: #111827; }
        .weight-price { font-weight: 700; color: #F97316; display: flex; align-items: center; gap: 0.5rem; }
        .radio-circle { width: 1rem; height: 1rem; border: 2px solid #9CA3AF; border-radius: 50%; transition: all 0.2s; }
        .weight-option.selected .radio-circle { border-color: #F97316; background-color: #F97316; }
        .success-card { text-align: center; padding: 2rem; }
        .success-icon { font-size: 3rem; margin-bottom: 1rem; }
        .success-message { font-size: 1.25rem; color: #111827; margin-bottom: 1.5rem; line-height: 1.5; }
        .success-details { font-size: 0.9rem; color: #6B7280; }
    `;

    return (
        <div className="container">
            <style>{embeddedCSS}</style>

            <div className="grid">
                {/* Main Content Area */}
                <div>
                    {/* Header */}
                    <div className="card header">
                        <div className="card-content">
                            <h1>ROSAE</h1>
                            <p>Customize Your Perfect Experience</p>
                        </div>
                    </div>

                    {/* Step 1: Choose Theme */}
                    <div className={`card step-1`} style={{ display: currentStep === 1 ? 'block' : 'none' }}>
                        <div className="card-content">
                            <h2 className="step-title">Choose Your Occasion</h2>
                            <div className="grid-3">
                                {themes.map((theme: any, index: number) => {
                                    const icons = ['🎂', '🥂', '💼'];
                                    const isSelected = selectedTheme?.id === theme.id;

                                    return (
                                        <div
                                            key={theme.id}
                                            onClick={() => handleThemeSelect(theme)}
                                            className={`option-card ${isSelected ? 'selected' : ''}`}
                                        >
                                            <div className="option-image">
                                                {theme.imageUrl ? (
                                                    <img
                                                        src={theme.imageUrl}
                                                        alt={theme.displayName || theme.name}
                                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                                                        }}
                                                    />
                                                ) : (
                                                    <div style={{ backgroundColor: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                                                        {icons[index] || '🎉'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="option-content">
                                                <h3 className="option-title">{theme.displayName || theme.name}</h3>
                                            </div>
                                            <div className={`badge ${isSelected ? 'is-visible' : ''}`}>Selected</div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Special Person Name Input */}
                            <div className="form-group" style={{ marginTop: '1.5rem' }}>
                                <label className="form-label">Name of the special person *</label>
                                <Input
                                    value={specialPersonName}
                                    onChange={(e) => setSpecialPersonName(e.target.value)}
                                    placeholder="Enter their name"
                                    className="form-input"
                                />
                            </div>

                            <div className="button-group">
                                <button className="btn btn-primary" onClick={nextStep} disabled={!specialPersonName.trim() || !selectedTheme}>
                                    Continue →
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Step 2: Choose Cakes */}
                    <div className="card step-2" style={{ display: currentStep === 2 ? 'block' : 'none' }}>
                        <div className="card-content">
                            <h2 className="step-title">Choose Your Cakes</h2>

                            {/* Cake Category Tabs */}
                            <div className="tab-buttons" style={{ marginBottom: '1.25rem' }}>
                                <button className={`tab-btn ${activeCakeTab === 'normal' ? 'active' : ''}`} onClick={() => setActiveCakeTab('normal')}>Normal Cakes</button>
                                <button className={`tab-btn ${activeCakeTab === 'premium' ? 'active' : ''}`} onClick={() => setActiveCakeTab('premium')}>Premium Cakes</button>
                            </div>

                            {activeCakeTab === 'normal' && (
                                <div className="cake-category active">
                                    <div className="grid-3">
                                        {(normalCakes || []).map((cake: any) => (
                                            <div
                                                key={cake.id}
                                                onClick={() => openWeightModal(cake)}
                                                className={`option-card ${selectedCakes.find(c => c.id === cake.id) ? 'selected' : ''}`}
                                            >
                                                <div className="option-image">
                                                    {cake.imageUrl ? (
                                                        <img
                                                            src={cake.imageUrl}
                                                            alt={cake.name}
                                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                                                            }}
                                                        />
                                                    ) : (
                                                        <div style={{ backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>🍫</div>
                                                    )}
                                                </div>
                                                <div className="option-content">
                                                    <h4 className="option-title">{cake.name}</h4>
                                                    <div className="option-price">
                                                        {cake.enableWeightPricing ? (
                                                            `From ₹${cake.price500gm || cake.price}`
                                                        ) : (
                                                            `₹${cake.price}`
                                                        )}
                                                    </div>
                                                </div>
                                                <div className={`badge ${selectedCakes.find(c => c.id === cake.id) ? 'is-visible' : ''}`}>Added</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {activeCakeTab === 'premium' && (
                                <div className="cake-category active">
                                    <div className="grid-3">
                                        {(premiumCakes || []).map((cake: any) => (
                                            <div
                                                key={cake.id}
                                                onClick={() => openWeightModal(cake)}
                                                className={`option-card ${selectedCakes.find(c => c.id === cake.id) ? 'selected' : ''}`}
                                            >
                                                <div className="option-image">
                                                    {cake.imageUrl ? (
                                                        <img
                                                            src={cake.imageUrl}
                                                            alt={cake.name}
                                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                                                            }}
                                                        />
                                                    ) : (
                                                        <div style={{ backgroundColor: '#FCE7F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>🍰</div>
                                                    )}
                                                </div>
                                                <div className="option-content">
                                                    <h4 className="option-title">{cake.name}</h4>
                                                    <div className="option-price">
                                                        {cake.enableWeightPricing ? (
                                                            `From ₹${cake.price500gm || cake.price}`
                                                        ) : (
                                                            `₹${cake.price}`
                                                        )}
                                                    </div>
                                                </div>
                                                <div className={`badge badge-premium ${selectedCakes.find(c => c.id === cake.id) ? 'is-visible' : ''}`}>Premium</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="button-group">
                                <button className="btn btn-outline" onClick={prevStep}>← Back</button>
                                <button className="btn btn-primary" onClick={nextStep}>Continue →</button>
                            </div>
                        </div>
                    </div>

                    {/* Step 3: Choose Decorations */}
                    <div className="card step-3" style={{ display: currentStep === 3 ? 'block' : 'none' }}>
                        <div className="card-content">
                            <h2 className="step-title">Choose Decorations</h2>
                            <div className="grid-3">
                                {(decorations || []).map((deco: any, index: number) => {
                                    const icons = ['🎈', '✨', '🌸'];
                                    const isSelected = selectedDecorations.find(d => d.id === deco.id);

                                    return (
                                        <div
                                            key={deco.id}
                                            onClick={() => toggleDecoration(deco)}
                                            className={`option-card ${isSelected ? 'selected' : ''}`}
                                        >
                                            <div className="option-image">
                                                {deco.imageUrl ? (
                                                    <img
                                                        src={deco.imageUrl}
                                                        alt={deco.displayName || deco.name}
                                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = 'https://via.placeholder.com/400x250?text=Image+Not+Found';
                                                        }}
                                                    />
                                                ) : (
                                                    <div style={{ backgroundColor: '#D1E9FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                                                        {icons[index] || '✨'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="option-content">
                                                <h4 className="option-title">{deco.displayName || deco.name}</h4>
                                                <div className="option-price">₹{deco.displayPrice || deco.price}</div>
                                            </div>
                                            <div className={`badge ${isSelected ? 'is-visible' : ''}`}>Added</div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Special Requests */}
                            <div className="form-group" style={{ marginTop: '1.5rem' }}>
                                <label className="form-label">Special Requests (Optional)</label>
                                <Textarea
                                    value={customRequests}
                                    onChange={(e) => setCustomRequests(e.target.value)}
                                    placeholder="Any special requests?"
                                    className="form-textarea"
                                    rows={4}
                                />
                            </div>

                            <div className="button-group">
                                <button className="btn btn-outline" onClick={prevStep}>← Back</button>
                                <button className="btn btn-primary" onClick={nextStep}>Continue →</button>
                            </div>
                        </div>
                    </div>

                    {/* Step 4: Contact Details */}
                    <div className="card step-4" style={{ display: currentStep === 4 ? 'block' : 'none' }}>
                        <div className="card-content">
                            <h2 className="step-title">Contact Details</h2>
                            <div className="form-group">
                                <label className="form-label">Your Name *</label>
                                <Input
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    placeholder="Enter your name"
                                    className="form-input"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Phone Number *</label>
                                <Input
                                    type="tel"
                                    value={customerPhone}
                                    onChange={(e) => setCustomerPhone(e.target.value)}
                                    placeholder="Enter phone number"
                                    className="form-input"
                                />
                            </div>

                            <div className="button-group">
                                <button className="btn btn-outline" onClick={prevStep}>← Back</button>
                                <button className="btn btn-primary" onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending || !customerName || !customerPhone}>
                                    {submitMutation.isPending ? "Submitting..." : finalPayable > 0 ? "Submit & Pay" : "Submit"}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Step 5: Success */}
                    <div className="card step-5" style={{ display: currentStep === 5 ? 'block' : 'none' }}>
                        <div className="card-content success-card">
                            <div className="success-icon">{finalPayable <= 0 ? '✅' : '🎉'}</div>
                            <p className="success-message">
                                {finalPayable <= 0
                                    ? "Thanks for your choice!"
                                    : `Thanks for your choice! Please pay ₹${finalPayable} at the venue.`
                                }
                            </p>
                            <p className="success-details">Reference: <strong className="text-gray-800">ROSAE-{new Date().toISOString().slice(0, 10).replace(/-/g, '')}-001</strong></p>
                        </div>
                    </div>
                </div>

                {/* Sidebar: Bill Summary */}
                <div className="sidebar">
                    <div className="card sidebar-card">
                        <div className="card-content">
                            <h3 className="sidebar-title">Bill Summary</h3>

                            <div className="bill-summary-total">
                                Total: ₹{finalPayable.toFixed(2)}
                            </div>

                            <div className="sidebar-detail">For: <span>{specialPersonName || 'N/A'}</span></div>
                            <div className="sidebar-detail">Contact: <span>{customerName || 'N/A'}</span> (<span>{customerPhone || 'N/A'}</span>)</div>

                            <hr style={{ margin: '1rem 0', border: 'none', borderTop: '2px solid #E5E7EB' }} />

                            <div>
                                {selectedTheme && (
                                    <div className="bill-item">
                                        <span className="bill-label">Theme: {selectedTheme.name || selectedTheme.displayName}</span>
                                        <span className="bill-value">Free</span>
                                    </div>
                                )}

                                {selectedCakes.map((cake) => {
                                    const quantity = cake.quantity || 1;
                                    let itemPrice = cake.price || 0;

                                    // Only apply weight-based pricing if cake has weight pricing AND a weight was selected
                                    if (cake.weight && (cake.price500gm != null || cake.price1000gm != null)) {
                                        if (cake.weight === '500gm' && cake.price500gm != null) {
                                            itemPrice = cake.price500gm;
                                        } else if ((cake.weight === '1kg' || cake.weight === '1000gm') && cake.price1000gm != null) {
                                            itemPrice = cake.price1000gm;
                                        }
                                    } else {
                                        // Use base price for non-weight-priced cakes
                                        itemPrice = cake.basePrice !== undefined ? cake.basePrice : cake.price;
                                    }
                                    
                                    const totalPrice = itemPrice * quantity;
                                    return (
                                        <div key={cake.id} className="bill-item">
                                            <span className="bill-label">Cake: {cake.name} {cake.weight ? `(${cake.weight})` : ''}</span>
                                            <span className="bill-value">₹{totalPrice.toFixed(2)}</span>
                                        </div>
                                    );
                                })}

                                {selectedDecorations.map((deco) => {
                                    const quantity = deco.quantity || 1;
                                    const price = deco.price || deco.displayPrice || 0;
                                    const totalPrice = price * quantity;
                                    return (
                                        <div key={deco.id} className="bill-item">
                                            <span className="bill-label">Decoration: {deco.name || deco.displayName}</span>
                                            <span className="bill-value">₹{totalPrice.toFixed(2)}</span>
                                        </div>
                                    );
                                })}
                            </div>

                            {customRequests && (
                                <div className="sidebar-detail" style={{ marginTop: '1rem' }}>
                                    <strong>Special Request:</strong> {customRequests}
                                </div>
                            )}

                            <hr style={{ margin: '1rem 0', border: 'none', borderTop: '2px solid #E5E7EB' }} />

                            <div className="bill-item">
                                <span className="bill-label">total</span>
                                <span className="bill-value">₹{totals.total.toFixed(2)}</span>
                            </div>
                            {totals.totalPointsUsed > 0 && (
                                <div className="bill-item" style={{ color: '#dc2626' }}>
                                    <span className="bill-label">credits</span>
                                    <span className="bill-value">-₹{totals.totalPointsUsed.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="bill-item" style={{ fontWeight: 'bold', fontSize: '1.1rem', marginTop: '0.5rem' }}>
                                <span className="bill-label">subtotal</span>
                                <span className="bill-value">₹{totals.subtotal.toFixed(2)}</span>
                            </div>

                            <div className="credits-box">
                                <p className="credits-title">Available Credits</p>
                                <p className="credits-amount">₹{remainingCredits}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Weight Selection Modal - custom centered modal */}
            {
                weightModalOpen && (
                    <div className="modal active" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
                        <div className="modal-content" style={{ maxWidth: 480 }}>
                            <div className="modal-header">
                                <h3 id="modalTitle" className="modal-title">Customize as per requirement</h3>
                                <button className="modal-close" onClick={() => setWeightModalOpen(false)} aria-label="Close modal">×</button>
                            </div>

                            <div style={{ display: 'grid', gap: 12 }}>
                                {modalCake && getWeightOptions(modalCake)?.map((option: any) => (
                                    <div
                                        key={option.weight}
                                        onClick={() => selectWeight(option.weight, option.price)}
                                        className={`weight-option ${selectedWeight?.weight === option.weight ? 'selected' : ''}`}
                                    >
                                        <div className="weight-details">{option.weight}</div>
                                        <div className="weight-price">₹{option.price}<span className="radio-circle" /></div>
                                    </div>
                                ))}

                                <Button onClick={confirmCakeSelection} className="btn btn-primary" disabled={!selectedWeight}>
                                    Confirm Cake
                                </Button>
                            </div>
                        </div>
                    </div>
                )
            }

        </div >
    );
}
