import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DecorationsManagement() {
  const { user } = useAuth();

  return (
    <Layout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white">Decorations Management</h1>
          <p className="text-gray-400 mt-2">Manage customer orders, themes, cakes, and decorations</p>
        </div>

        <Tabs defaultValue="customer-orders" className="w-full">
          <TabsList className="bg-rosae-dark-gray border border-gray-600 mb-6">
            <TabsTrigger 
              value="customer-orders"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white"
            >
              Customer Orders
            </TabsTrigger>
            <TabsTrigger 
              value="themes"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white"
            >
              Themes
            </TabsTrigger>
            <TabsTrigger 
              value="cakes"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white"
            >
              Cakes
            </TabsTrigger>
            <TabsTrigger 
              value="decorations"
              className="data-[state=active]:bg-rosae-red data-[state=active]:text-white"
            >
              Decorations
            </TabsTrigger>
          </TabsList>

          <TabsContent value="customer-orders">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <CardTitle className="text-white">Customer Orders</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-gray-400 text-center py-8">
                  Tab content will be implemented
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="themes">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <CardTitle className="text-white">Themes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-gray-400 text-center py-8">
                  Tab content will be implemented
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="cakes">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <CardTitle className="text-white">Cakes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-gray-400 text-center py-8">
                  Tab content will be implemented
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="decorations">
            <Card className="bg-rosae-dark-gray border-gray-600">
              <CardHeader>
                <CardTitle className="text-white">Decorations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-gray-400 text-center py-8">
                  Tab content will be implemented
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
