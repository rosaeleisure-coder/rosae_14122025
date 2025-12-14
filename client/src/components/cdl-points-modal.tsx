import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, Copy, MessageCircle, Check } from "lucide-react";

interface Booking {
  id: string;
  customerName: string;
  phoneNumber?: string;
  [key: string]: any;
}

interface CdlPointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking | null;
}

export function CDLPointsModal({ isOpen, onClose, booking }: CdlPointsModalProps) {
  const { toast } = useToast();
  const [cakePoints, setCakePoints] = useState("");
  const [themePoints, setThemePoints] = useState("");
  const [decorationPoints, setDecorationPoints] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const totalPoints = (Number(cakePoints) || 0) + (Number(themePoints) || 0) + (Number(decorationPoints) || 0);

  useEffect(() => {
    if (!isOpen) {
      setCakePoints("");
      setThemePoints("");
      setDecorationPoints("");
      setGeneratedLink(null);
      setCopied(false);
    }
  }, [isOpen]);

  const createLinkMutation = useMutation({
    mutationFn: async () => {
      if (!booking) throw new Error("No booking selected");

      const response = await apiRequest("POST", "/api/cdl/links/create", {
        bookingId: booking.id,
        cakePoints: Number(cakePoints) || 0,
        themePoints: Number(themePoints) || 0,
        decorationPoints: Number(decorationPoints) || 0,
        totalPoints,
      });

      return await response.json();
    },
    onSuccess: (data) => {
      // Always use the URL from backend to ensure correct protocol (HTTP/HTTPS)
      // Backend uses PUBLIC_BASE_URL which should match the actual deployment
      const fullLink = data.url || `${window.location.origin}/cdl/${data.link?.token || data.token}`;
      setGeneratedLink(fullLink);

      navigator.clipboard.writeText(fullLink).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });

      toast({
        title: "Success",
        description: "CDL link generated and copied to clipboard",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate CDL link",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast({
          title: "Copied",
          description: "Link copied to clipboard",
        });
      });
    }
  };

  const handleWhatsAppShare = () => {
    if (generatedLink && booking?.phoneNumber) {
      const message = `Hi ${booking.customerName}, here is your personalized CDL link: ${generatedLink}`;
      const whatsappUrl = `https://wa.me/${booking.phoneNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (totalPoints <= 0) {
      toast({
        title: "Validation Error",
        description: "Total points must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    createLinkMutation.mutate();
  };

  const handleClose = () => {
    setCakePoints("");
    setThemePoints("");
    setDecorationPoints("");
    setGeneratedLink(null);
    setCopied(false);
    onClose();
  };

  if (!booking) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-rosae-dark-gray border-gray-600 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">
            CDL Points Assignment
          </DialogTitle>
          <p className="text-gray-400 text-sm">
            Customer: {booking.customerName}
          </p>
        </DialogHeader>

        {!generatedLink ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cakePoints" className="text-gray-300">
                  Cake Points (₹)
                </Label>
                <Input
                  id="cakePoints"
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
                <Label htmlFor="themePoints" className="text-gray-300">
                  Theme Points (₹)
                </Label>
                <Input
                  id="themePoints"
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
                <Label htmlFor="decorationPoints" className="text-gray-300">
                  Decoration Points (₹)
                </Label>
                <Input
                  id="decorationPoints"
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
                onClick={handleClose}
                className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createLinkMutation.isPending || totalPoints <= 0}
                className="flex-1 bg-rosae-red hover:bg-rosae-dark-red"
              >
                <Link className="mr-2 w-4 h-4" />
                {createLinkMutation.isPending ? "Generating..." : "Generate Link"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
              <p className="text-sm text-gray-400 mb-2">Generated Link:</p>
              <p className="text-white break-all font-mono text-sm">{generatedLink}</p>
            </div>

            <div className="space-y-3">
              <Button
                onClick={handleCopyLink}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white"
              >
                {copied ? (
                  <>
                    <Check className="mr-2 w-4 h-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 w-4 h-4" />
                    Copy Link
                  </>
                )}
              </Button>

              {booking.phoneNumber && (
                <Button
                  onClick={handleWhatsAppShare}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  <MessageCircle className="mr-2 w-4 h-4" />
                  Send via WhatsApp
                </Button>
              )}

              <Button
                onClick={handleClose}
                variant="outline"
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
