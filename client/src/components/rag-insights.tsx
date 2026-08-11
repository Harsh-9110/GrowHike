import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, TrendingUp, TrendingDown, Search, ShieldAlert, Sparkles, CheckCircle2 } from "lucide-react";
import type { Stock } from "@shared/schema";

interface RAGInsightsProps {
  stock: Stock | null;
}

export default function RAGInsights({ stock }: RAGInsightsProps) {
  const [ragQueryText, setRagQueryText] = useState('');

  // Fetch LLM Stock Summary
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['/api/ai/analyze', stock?.id],
    queryFn: async () => {
      if (!stock) return null;
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockId: stock.id }),
      });
      if (!res.ok) throw new Error('Failed to fetch summary');
      return res.json();
    },
    enabled: !!stock,
  });

  // RAG Query Mutation
  const ragMutation = useMutation({
    mutationFn: async (queryStr: string) => {
      const res = await fetch('/api/ai/rag/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryStr,
          stockId: stock?.id,
        }),
      });
      if (!res.ok) throw new Error('Failed RAG search');
      return res.json();
    },
  });

  const handleRagSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragQueryText.trim()) return;
    ragMutation.mutate(ragQueryText);
  };

  const currency = stock?.currency === 'USD' ? '$' : '₹';

  return (
    <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm">
      <CardHeader className="py-3 px-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-purple-700 dark:text-purple-400">
            <Sparkles className="h-5 w-5 text-purple-600" />
            LLM Financial Summarization & RAG Pipeline
          </CardTitle>
          <Badge variant="outline" className="bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300">
            GenAI + Document Indexing
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        <Tabs defaultValue="summary" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="summary">LLM Contextual Summary</TabsTrigger>
            <TabsTrigger value="rag">RAG Document Explorer</TabsTrigger>
          </TabsList>

          {/* LLM Summary Tab */}
          <TabsContent value="summary" className="space-y-4">
            {summaryLoading ? (
              <div className="py-8 text-center text-sm text-gray-500">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600 mx-auto mb-2"></div>
                Generating LLM Financial Analysis...
              </div>
            ) : summary ? (
              <div className="space-y-4">
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-800 rounded-lg text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                  <p className="font-semibold text-purple-800 dark:text-purple-300 mb-1">Executive Summary:</p>
                  {summary.summaryText}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-md border border-gray-200 dark:border-gray-700 text-center">
                    <p className="text-[11px] text-gray-500 uppercase font-medium">12M Target</p>
                    <p className="text-sm font-bold text-green-600">{summary.keyMetrics?.targetPrice12M}</p>
                  </div>
                  <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-md border border-gray-200 dark:border-gray-700 text-center">
                    <p className="text-[11px] text-gray-500 uppercase font-medium">Est P/E Ratio</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{summary.keyMetrics?.peRatioEstimate}</p>
                  </div>
                  <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-md border border-gray-200 dark:border-gray-700 text-center">
                    <p className="text-[11px] text-gray-500 uppercase font-medium">Rev Growth</p>
                    <p className="text-sm font-bold text-purple-600">{summary.keyMetrics?.revenueGrowthEstimate}</p>
                  </div>
                  <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-md border border-gray-200 dark:border-gray-700 text-center">
                    <p className="text-[11px] text-gray-500 uppercase font-medium">Risk Score</p>
                    <Badge variant={summary.riskScore === 'LOW' ? 'default' : 'secondary'} className="text-[10px] mt-0.5">
                      {summary.riskScore}
                    </Badge>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-green-50/70 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <p className="text-xs font-bold text-green-700 dark:text-green-400 flex items-center gap-1.5 mb-2">
                      <TrendingUp className="h-4 w-4" /> Bullish Drivers
                    </p>
                    <ul className="space-y-1 text-xs text-gray-700 dark:text-gray-300">
                      {summary.bullishFactors?.map((b: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-green-600 font-bold">•</span> {b}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-xs font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5 mb-2">
                      <TrendingDown className="h-4 w-4" /> Risk Factors
                    </p>
                    <ul className="space-y-1 text-xs text-gray-700 dark:text-gray-300">
                      {summary.bearishFactors?.map((b: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-red-600 font-bold">•</span> {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-gray-500">
                Select a stock from the sidebar to view LLM financial summarization.
              </div>
            )}
          </TabsContent>

          {/* RAG Document Explorer Tab */}
          <TabsContent value="rag" className="space-y-4">
            <form onSubmit={handleRagSearch} className="flex gap-2">
              <Input
                value={ragQueryText}
                onChange={(e) => setRagQueryText(e.target.value)}
                placeholder="Query earnings, cash flow, SEC/SEBI disclosures..."
                className="text-sm flex-1"
              />
              <Button type="submit" disabled={ragMutation.isPending} className="bg-purple-600 hover:bg-purple-700 text-white">
                <Search className="h-4 w-4 mr-1" /> Search RAG
              </Button>
            </form>

            {ragMutation.isPending && (
              <div className="py-4 text-center text-xs text-gray-500">
                Running RAG vector search across financial document index...
              </div>
            )}

            {ragMutation.data ? (
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span className="font-semibold text-purple-700 dark:text-purple-300">RAG Grounded Response</span>
                    <Badge variant="outline" className="text-[10px] text-green-600">
                      Confidence: {ragMutation.data.confidence}%
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{ragMutation.data.answer}</p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-purple-600" /> Retrieved Source Documents:
                  </p>
                  {ragMutation.data.retrievedDocuments?.map((doc: any) => (
                    <div key={doc.id} className="p-2.5 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900 rounded text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-purple-800 dark:text-purple-300">{doc.title}</span>
                        <span className="text-[10px] text-gray-400">{doc.publishedDate}</span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300 text-[11px]">{doc.snippet}</p>
                      <p className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">Source: {doc.source}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-gray-500">
                Type a query above to execute RAG document retrieval over financial filings, press releases, and technical reports.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
