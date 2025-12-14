import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Loader2 } from "lucide-react";

interface Booking {
    id: string;
    customerName: string;
    phoneNumber?: string;
    [key: string]: any;
}

interface CdlEditPointsModalProps {
    isOpen: boolean;
    onClose: () => void;
    booking: Booking | null;
}

export function CDLEditPointsModal({ isOpen, onClose, booking }: CdlEditPointsModalProps) {
    const { toast } = useToast();
    const [cakePoints, setCakePoints] = useState("");
    const [themePoints, setThemePoints] = useState("");
    const [decorationPoints, setDecorationPoints] = useState("");

    const totalPoints = (Number(cakePoints) || 0) + (Number(themePoints) || 0) + (Number(decorationPoints) || 0);

    // Fetch existing points when modal opens
    const { data: existingLink, isLoading: isLoadingLink } = useQuery({
        queryKey: ["/api/cdl/links/booking", booking?.id],
        queryFn: async () => {
            if (!booking?.id) return null;
            try {
                const res = await apiRequest("GET", `/api/cdl/links/booking/${booking.id}`);
                if (!res.ok) return null;
                return await res.json();
            } catch (e) {
                return null;
            }
        },
        enabled: isOpen && !!booking?.id,
    });

    useEffect(() => {
        if (isOpen && existingLink?.link) {
            setCakePoints(String(existingLink.link.cakePoints || 0));
            setThemePoints(String(existingLink.link.themePoints || 0));
            setDecorationPoints(String(existingLink.link.decorationPoints || 0));
        } else if (!isOpen) {
            setCakePoints("");
            setThemePoints("");
            setDecorationPoints("");
        }
    }, [isOpen, existingLink]);

    const updatePointsMutation = useMutation({
        mutationFn: async () => {
            if (!booking) throw new Error("No booking selected");

            const response = await apiRequest("PATCH", `/api/cdl/links/booking/${booking.id}/points`, {
                cakePoints: Number(cakePoints) || 0,
                themePoints: Number(themePoints) || 0,
                decorationPoints: Number(decorationPoints) || 0,
            });

            return await response.json();
        },
        onSuccess: () => {
            toast({
                title: "Success",
                description: "CDL points updated successfully",
            });
            queryClient.invalidateQueries({ queryKey: ["/api/cdl/links/booking", booking?.id] });
            onClose();
        },
        onError: (error: Error) => {
            toast({
                title: "Error",
                description: error.message || "Failed to update CDL points",
                variant: "destructive",
            });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updatePointsMutation.mutate();
    };

    if (!booking) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-white">
                        Edit CDL Points
                    </DialogTitle>
                    <p className="text-gray-400 text-sm">
                        Customer: {booking.customerName}
                    </p>
                </DialogHeader>

                {isLoadingLink ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-rosae-red" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-cakePoints" className="text-gray-300">
                                    Cake Points (₹)
                                </Label>
                                <Input
                                    id="edit-cakePoints"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="0"
                                    value={cakePoints}
                                    onChange={(e) => setCakePoints(e.target.value)}
                                    className="bg-gray-800 border-gray-600 text-white"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="edit-themePoints" className="text-gray-300">
                                    Theme Points (₹)
                                </Label>
                                <Input
                                    id="edit-themePoints"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="0"
                                    value={themePoints}
                                    onChange={(e) => setThemePoints(e.target.value)}
                                    className="bg-gray-800 border-gray-600 text-white"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="edit-decorationPoints" className="text-gray-300">
                                    Decoration Points (₹)
                                </Label>
                                <Input
                                    id="edit-decorationPoints"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="0"
                                    value={decorationPoints}
                                    onChange={(e) => setDecorationPoints(e.target.value)}
                                    className="bg-gray-800 border-gray-600 text-white"
                                />
                            </div>

                            <div className="pt-4 border-t border-gray-600">
                                <div className="flex justify-between items-center">
                                    <span className="text-lg font-semibold text-gray-300">Total Points:</span>
                                    <span className="text-2xl font-bold text-rosae-red">₹{totalPoints.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex space-x-4 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={updatePointsMutation.isPending}
                                className="flex-1 bg-rosae-red hover:bg-rosae-dark-red"
                            >
                                {updatePointsMutation.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <Save className="mr-2 w-4 h-4" />
                                        Update Points
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
