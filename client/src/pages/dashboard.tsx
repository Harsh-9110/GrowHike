import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Moon, Sun, Search, LogOut, Radio, Database, RefreshCw, Bot, Sparkles, LineChart } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import StockList from "@/components/stock-list";
import StockChart from "@/components/stock-chart";
import TradingPanel from "@/components/trading-panel";
import PortfolioSummary from "@/components/portfolio-summary";
import AIPrediction from "@/components/ai-prediction";
import AIAgentChat from "@/components/ai-agent-chat";
import RAGInsights from "@/components/rag-insights";
import type { Stock, IPO } from "@shared/schema";

export default function Dashboard() {
  const { theme, toggleTheme } = useTheme();
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedMarket, setSelectedMarket] = useState<string>('indian');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [activeTab, setActiveTab] = useState<string>('stocks');
  const [mainViewTab, setMainViewTab] = useState<string>('trading');
  const [liveDataEnabled, setLiveDataEnabled] = useState<boolean>(true);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, isLoading, toast]);

  // Fetch stocks
  const { data: stocks = [], isLoading: stocksLoading, refetch: refetchStocks } = useQuery({
    queryKey: ['/api/stocks', selectedMarket, searchQuery, liveDataEnabled],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedMarket !== 'both') params.append('market', selectedMarket);
      if (searchQuery) params.append('search', searchQuery);
      if (liveDataEnabled) params.append('live', 'true');

      const response = await fetch(`/api/stocks?${params}`);
      if (!response.ok) throw new Error('Failed to fetch stocks');
      return response.json();
    },
    enabled: !!user,
    refetchInterval: liveDataEnabled ? 30000 : false,
  });

  // Fetch IPOs
  const { data: ipos = [], isLoading: iposLoading, refetch: refetchIPOs } = useQuery({
    queryKey: ['/api/ipos', selectedMarket, searchQuery, liveDataEnabled],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedMarket !== 'both') params.append('market', selectedMarket);
      if (searchQuery) params.append('search', searchQuery);
      if (liveDataEnabled) params.append('live', 'true');

      const response = await fetch(`/api/ipos?${params}`);
      if (!response.ok) throw new Error('Failed to fetch IPOs');
      return response.json();
    },
    enabled: !!user,
    refetchInterval: liveDataEnabled ? 60000 : false,
  });

  // Fetch portfolio
  const { data: portfolio } = useQuery({
    queryKey: ['/api/portfolio'],
    enabled: !!user,
  });

  // Seed data mutation (for development)
  const seedDataMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/seed', { method: 'POST' });
      if (!response.ok) throw new Error('Failed to seed data');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/stocks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ipos'] });
      toast({
        title: "Success",
        description: "Sample data loaded successfully",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to load sample data",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const handleStockSelect = (stock: Stock) => {
    setSelectedStock(stock);
  };

  const toggleLiveData = () => {
    setLiveDataEnabled(!liveDataEnabled);
    toast({
      title: liveDataEnabled ? "Switched to Cached Data" : "Switched to Live Data",
      description: liveDataEnabled
        ? "Now showing cached database data"
        : "Now fetching live data from market APIs",
    });
  };

  const refreshData = async () => {
    await Promise.all([refetchStocks(), refetchIPOs()]);
    toast({
      title: "Data Refreshed",
      description: "Latest market data has been loaded",
    });
  };

  // Auto-select first stock when stocks load
  useEffect(() => {
    if (stocks.length > 0 && !selectedStock) {
      setSelectedStock(stocks[0]);
    }
  }, [stocks, selectedStock]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading GROW HIKE Platform...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 transition-colors duration-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-extrabold text-green-600 tracking-tight" data-testid="logo">
              GROW HIKE
            </h1>
            <Badge variant="outline" className="bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border-green-300 text-xs">
              AI Stock Analytics Platform
            </Badge>
          </div>

          <div className="flex items-center space-x-3">
            {stocks.length === 0 && (
              <Button
                onClick={() => seedDataMutation.mutate()}
                disabled={seedDataMutation.isPending}
                variant="outline"
                size="sm"
                data-testid="seed-data-button"
              >
                Load Sample Data
              </Button>
            )}

            <div className="flex items-center space-x-2">
              <img
                src={(user as any)?.profileImageUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&w=32&h=32&fit=crop&crop=face"}
                alt="User Profile"
                className="w-8 h-8 rounded-full object-cover border border-green-500"
                data-testid="user-avatar"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300" data-testid="user-name">
                {(user as any)?.firstName || (user as any)?.email || 'User'}
              </span>
            </div>

            {/* Live Data Status */}
            <Button
              variant={liveDataEnabled ? "default" : "outline"}
              size="sm"
              onClick={toggleLiveData}
              className="gap-2 bg-green-600 hover:bg-green-700 text-white"
              data-testid="live-data-toggle"
            >
              {liveDataEnabled ? (
                <Radio className="h-4 w-4 text-white animate-pulse" />
              ) : (
                <Database className="h-4 w-4" />
              )}
              {liveDataEnabled ? "LIVE APIS ACTIVE" : "CACHED MODE"}
            </Button>

            {/* Refresh Button */}
            <Button variant="outline" size="sm" onClick={refreshData} data-testid="refresh-data">
              <RefreshCw className="h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              data-testid="theme-toggle"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              data-testid="logout-button"
            >
              <LogOut className="h-4 w-4 mr-1" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-3.8rem)]">
        {/* Sidebar */}
        <aside className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-colors duration-300">
          {/* Market Selection */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-700">
            <div className="flex space-x-1.5 bg-gray-100 dark:bg-gray-700/60 rounded-lg p-1">
              <Button
                variant={selectedMarket === 'indian' ? 'default' : 'ghost'}
                size="sm"
                className={`flex-1 text-xs ${selectedMarket === 'indian' ? 'bg-green-600 text-white' : ''}`}
                onClick={() => setSelectedMarket('indian')}
                data-testid="market-indian"
              >
                NSE / BSE
              </Button>
              <Button
                variant={selectedMarket === 'international' ? 'default' : 'ghost'}
                size="sm"
                className={`flex-1 text-xs ${selectedMarket === 'international' ? 'bg-green-600 text-white' : ''}`}
                onClick={() => setSelectedMarket('international')}
                data-testid="market-international"
              >
                NASDAQ / NYSE
              </Button>
              <Button
                variant={selectedMarket === 'both' ? 'default' : 'ghost'}
                size="sm"
                className={`flex-1 text-xs ${selectedMarket === 'both' ? 'bg-green-600 text-white' : ''}`}
                onClick={() => setSelectedMarket('both')}
                data-testid="market-both"
              >
                All
              </Button>
            </div>
          </div>

          {/* Search Box */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search symbol, IPO, company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-sm"
                data-testid="search-input"
              />
            </div>
          </div>

          {/* Navigation Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-2 m-3 mb-0">
              <TabsTrigger value="stocks" data-testid="tab-stocks">Stocks</TabsTrigger>
              <TabsTrigger value="ipos" data-testid="tab-ipos">IPO GMP Analytics</TabsTrigger>
            </TabsList>

            <TabsContent value="stocks" className="flex-1 overflow-hidden m-0">
              <StockList
                stocks={stocks}
                loading={stocksLoading}
                selectedStock={selectedStock}
                onStockSelect={handleStockSelect}
              />
            </TabsContent>

            <TabsContent value="ipos" className="flex-1 overflow-hidden m-0">
              <div className="overflow-y-auto p-3 space-y-3" data-testid="ipo-list">
                {iposLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">Loading IPO GMP Data...</p>
                  </div>
                ) : ipos.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 dark:text-gray-400 text-sm">No IPOs found</p>
                  </div>
                ) : (
                  ipos.map((ipo: IPO) => (
                    <Card key={ipo.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/60 cursor-pointer transition-colors" data-testid={`ipo-${ipo.id}`}>
                      <CardContent className="p-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold text-sm text-gray-900 dark:text-white">{ipo.name}</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Price Band: INR {ipo.priceRangeLow}-{ipo.priceRangeHigh}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <Badge variant={ipo.type === 'mainboard' ? 'default' : 'secondary'} className="text-[10px]">
                                {ipo.type === 'mainboard' ? 'Mainboard' : 'SME'}
                              </Badge>
                              <span className="text-[10px] text-gray-400">
                                {ipo.openDate ? new Date(ipo.openDate).toLocaleDateString() : 'TBA'}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-sm font-bold ${parseFloat(ipo.gmp || '0') >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              GMP: {parseFloat(ipo.gmp || '0') >= 0 ? '+' : ''}INR {ipo.gmp}
                            </p>
                            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">{ipo.gmpPercent}% Listing Gain</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 bg-gray-50 dark:bg-gray-900 overflow-y-auto flex flex-col">
          {/* Main View Mode Selector Header */}
          <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-2.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold uppercase text-gray-500 tracking-wider">Analysis Mode:</span>
              <div className="flex space-x-1.5 bg-gray-100 dark:bg-gray-700/60 rounded-lg p-1">
                <Button
                  variant={mainViewTab === 'trading' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setMainViewTab('trading')}
                  className={`text-xs py-1 h-7 ${mainViewTab === 'trading' ? 'bg-green-600 text-white' : ''}`}
                >
                  <LineChart className="h-3.5 w-3.5 mr-1" /> Stock Trading & Charts
                </Button>
                <Button
                  variant={mainViewTab === 'agent' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setMainViewTab('agent')}
                  className={`text-xs py-1 h-7 ${mainViewTab === 'agent' ? 'bg-green-600 text-white' : ''}`}
                >
                  <Bot className="h-3.5 w-3.5 mr-1" /> GenAI Financial Agent
                </Button>
                <Button
                  variant={mainViewTab === 'rag' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setMainViewTab('rag')}
                  className={`text-xs py-1 h-7 ${mainViewTab === 'rag' ? 'bg-purple-600 text-white' : ''}`}
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1" /> LLM Summarization & RAG
                </Button>
              </div>
            </div>

            {selectedStock && (
              <div className="text-right flex items-center gap-3">
                <div>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">{selectedStock.name} ({selectedStock.symbol})</span>
                  <span className="ml-2 text-xs text-gray-500">{selectedStock.currency === 'USD' ? '$' : 'INR '}{selectedStock.currentPrice}</span>
                </div>
              </div>
            )}
          </div>

          {/* Main View Content Switcher */}
          <div className="flex-1 p-6">
            {mainViewTab === 'trading' && (
              selectedStock ? (
                <div className="h-full flex flex-col space-y-6">
                  {/* Stock Header Banner */}
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white" data-testid="selected-stock-name">
                          {selectedStock.name}
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400" data-testid="selected-stock-symbol">
                          {selectedStock.symbol} • {selectedStock.exchange} • {selectedStock.market.toUpperCase()} MARKET
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-extrabold text-gray-900 dark:text-white" data-testid="selected-stock-price">
                          {selectedStock.currency === 'USD' ? '$' : 'INR '}{selectedStock.currentPrice}
                        </p>
                        <p className={`text-base font-semibold ${parseFloat(selectedStock.dayChange || '0') >= 0 ? 'text-green-600' : 'text-red-600'}`} data-testid="selected-stock-change">
                          {parseFloat(selectedStock.dayChange || '0') >= 0 ? '+' : ''}{selectedStock.dayChange} ({selectedStock.dayChangePercent}%)
                        </p>
                      </div>
                    </div>

                    {/* Stock Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                      <Card className="bg-gray-50/70 dark:bg-gray-700/40">
                        <CardContent className="p-3">
                          <p className="text-[11px] text-gray-500 uppercase font-semibold">Previous Close</p>
                          <p className="text-base font-bold text-gray-900 dark:text-white" data-testid="stock-open">
                            {selectedStock.currency === 'USD' ? '$' : 'INR '}{selectedStock.previousClose}
                          </p>
                        </CardContent>
                      </Card>
                      <Card className="bg-gray-50/70 dark:bg-gray-700/40">
                        <CardContent className="p-3">
                          <p className="text-[11px] text-gray-500 uppercase font-semibold">24H High</p>
                          <p className="text-base font-bold text-green-600" data-testid="stock-high">
                            {selectedStock.currency === 'USD' ? '$' : 'INR '}{selectedStock.dayHigh}
                          </p>
                        </CardContent>
                      </Card>
                      <Card className="bg-gray-50/70 dark:bg-gray-700/40">
                        <CardContent className="p-3">
                          <p className="text-[11px] text-gray-500 uppercase font-semibold">24H Low</p>
                          <p className="text-base font-bold text-red-600" data-testid="stock-low">
                            {selectedStock.currency === 'USD' ? '$' : 'INR '}{selectedStock.dayLow}
                          </p>
                        </CardContent>
                      </Card>
                      <Card className="bg-gray-50/70 dark:bg-gray-700/40">
                        <CardContent className="p-3">
                          <p className="text-[11px] text-gray-500 uppercase font-semibold">Trading Volume</p>
                          <p className="text-base font-bold text-gray-900 dark:text-white" data-testid="stock-volume">
                            {selectedStock.volume ? (selectedStock.volume / 1000000).toFixed(2) + 'M' : 'N/A'}
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  {/* Chart and Trading Panel Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                      <StockChart stock={selectedStock} liveDataEnabled={liveDataEnabled} />
                    </div>

                    <div className="space-y-6">
                      <AIPrediction stock={selectedStock} />
                      <TradingPanel stock={selectedStock} portfolio={portfolio as any} />
                      <PortfolioSummary portfolio={portfolio as any} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Select a Stock</h3>
                    <p className="text-gray-600 dark:text-gray-400">Choose a stock from the sidebar to view live trading charts and predictions.</p>
                  </div>
                </div>
              )
            )}

            {mainViewTab === 'agent' && (
              <div className="max-w-4xl mx-auto">
                <AIAgentChat stock={selectedStock} />
              </div>
            )}

            {mainViewTab === 'rag' && (
              <div className="max-w-4xl mx-auto">
                <RAGInsights stock={selectedStock} />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
