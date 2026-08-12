import {
  users,
  stocks,
  ipos,
  portfolios,
  holdings,
  orders,
  predictions,
  priceHistory,
  type User,
  type UpsertUser,
  type Stock,
  type InsertStock,
  type IPO,
  type InsertIPO,
  type Portfolio,
  type InsertPortfolio,
  type Holding,
  type InsertHolding,
  type Order,
  type InsertOrder,
  type Prediction,
  type InsertPrediction,
  type PriceHistory,
  type InsertPriceHistory,
} from "../shared/schema";
import { db } from "./db";
import { eq, desc, asc, like, or, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Stock operations
  getStocks(market?: string): Promise<Stock[]>;
  getStock(id: string): Promise<Stock | undefined>;
  searchStocks(query: string, market?: string): Promise<Stock[]>;
  upsertStock(stock: InsertStock): Promise<Stock>;
  
  // IPO operations
  getIPOs(market?: string): Promise<IPO[]>;
  searchIPOs(query: string, market?: string): Promise<IPO[]>;
  upsertIPO(ipo: InsertIPO): Promise<IPO>;
  
  // Portfolio operations
  getPortfolio(userId: string): Promise<Portfolio | undefined>;
  createPortfolio(portfolio: InsertPortfolio): Promise<Portfolio>;
  updatePortfolio(id: string, updates: Partial<Portfolio>): Promise<Portfolio>;
  
  // Holdings operations
  getHoldings(portfolioId: string): Promise<Holding[]>;
  getHolding(portfolioId: string, stockId: string): Promise<Holding | undefined>;
  upsertHolding(holding: InsertHolding): Promise<Holding>;
  deleteHolding(id: string): Promise<void>;
  
  // Order operations
  createOrder(order: InsertOrder): Promise<Order>;
  getOrders(portfolioId: string, limit?: number): Promise<Order[]>;
  updateOrder(id: string, updates: Partial<Order>): Promise<Order>;
  
  // Predictions operations
  getPredictions(stockId?: string, ipoId?: string): Promise<Prediction[]>;
  createPrediction(prediction: InsertPrediction): Promise<Prediction>;
  
  // Price history operations
  getPriceHistory(stockId: string, days?: number): Promise<PriceHistory[]>;
  addPriceHistory(priceData: InsertPriceHistory): Promise<PriceHistory>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Stock operations
  async getStocks(market?: string): Promise<Stock[]> {
    if (market && market !== 'both') {
      return await db.select().from(stocks)
        .where(eq(stocks.market, market))
        .orderBy(asc(stocks.name));
    }
    
    return await db.select().from(stocks).orderBy(asc(stocks.name));
  }

  async getStock(id: string): Promise<Stock | undefined> {
    const [stock] = await db.select().from(stocks).where(eq(stocks.id, id));
    return stock;
  }

  async searchStocks(query: string, market?: string): Promise<Stock[]> {
    const conditions = [
      or(
        like(stocks.name, `%${query}%`),
        like(stocks.symbol, `%${query}%`)
      )
    ];
    
    if (market && market !== 'both') {
      conditions.push(eq(stocks.market, market));
    }
    
    return await db.select().from(stocks)
      .where(and(...conditions))
      .orderBy(asc(stocks.name));
  }

  async upsertStock(stock: InsertStock): Promise<Stock> {
    const [result] = await db
      .insert(stocks)
      .values(stock)
      .onConflictDoUpdate({
        target: stocks.id,
        set: {
          ...stock,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // IPO operations
  async getIPOs(market?: string): Promise<IPO[]> {
    if (market && market !== 'both') {
      return await db.select().from(ipos)
        .where(eq(ipos.market, market))
        .orderBy(desc(ipos.openDate));
    }
    
    return await db.select().from(ipos).orderBy(desc(ipos.openDate));
  }

  async searchIPOs(query: string, market?: string): Promise<IPO[]> {
    const conditions = [like(ipos.name, `%${query}%`)];
    
    if (market && market !== 'both') {
      conditions.push(eq(ipos.market, market));
    }
    
    return await db.select().from(ipos)
      .where(and(...conditions))
      .orderBy(desc(ipos.openDate));
  }

  async upsertIPO(ipo: InsertIPO): Promise<IPO> {
    const [result] = await db
      .insert(ipos)
      .values(ipo)
      .onConflictDoUpdate({
        target: ipos.id,
        set: ipo,
      })
      .returning();
    return result;
  }

  // Portfolio operations
  async getPortfolio(userId: string): Promise<Portfolio | undefined> {
    const [portfolio] = await db.select().from(portfolios).where(eq(portfolios.userId, userId));
    return portfolio;
  }

  async createPortfolio(portfolio: InsertPortfolio): Promise<Portfolio> {
    const [result] = await db.insert(portfolios).values(portfolio).returning();
    return result;
  }

  async updatePortfolio(id: string, updates: Partial<Portfolio>): Promise<Portfolio> {
    const [result] = await db
      .update(portfolios)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(portfolios.id, id))
      .returning();
    return result;
  }

  // Holdings operations
  async getHoldings(portfolioId: string): Promise<Holding[]> {
    return await db.select().from(holdings).where(eq(holdings.portfolioId, portfolioId));
  }

  async getHolding(portfolioId: string, stockId: string): Promise<Holding | undefined> {
    const [holding] = await db
      .select()
      .from(holdings)
      .where(and(eq(holdings.portfolioId, portfolioId), eq(holdings.stockId, stockId)));
    return holding;
  }

  async upsertHolding(holding: InsertHolding): Promise<Holding> {
    const existing = await this.getHolding(holding.portfolioId, holding.stockId);
    
    if (existing) {
      const [result] = await db
        .update(holdings)
        .set({ ...holding, updatedAt: new Date() })
        .where(eq(holdings.id, existing.id))
        .returning();
      return result;
    } else {
      const [result] = await db.insert(holdings).values(holding).returning();
      return result;
    }
  }

  async deleteHolding(id: string): Promise<void> {
    await db.delete(holdings).where(eq(holdings.id, id));
  }

  // Order operations
  async createOrder(order: InsertOrder): Promise<Order> {
    const [result] = await db.insert(orders).values(order).returning();
    return result;
  }

  async getOrders(portfolioId: string, limit = 50): Promise<Order[]> {
    return await db
      .select()
      .from(orders)
      .where(eq(orders.portfolioId, portfolioId))
      .orderBy(desc(orders.createdAt))
      .limit(limit);
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
    const [result] = await db
      .update(orders)
      .set(updates)
      .where(eq(orders.id, id))
      .returning();
    return result;
  }

  // Predictions operations
  async getPredictions(stockId?: string, ipoId?: string): Promise<Prediction[]> {
    if (stockId) {
      return await db.select().from(predictions)
        .where(eq(predictions.stockId, stockId))
        .orderBy(desc(predictions.createdAt));
    } else if (ipoId) {
      return await db.select().from(predictions)
        .where(eq(predictions.ipoId, ipoId))
        .orderBy(desc(predictions.createdAt));
    }
    
    return await db.select().from(predictions).orderBy(desc(predictions.createdAt));
  }

  async createPrediction(prediction: InsertPrediction): Promise<Prediction> {
    const [result] = await db.insert(predictions).values(prediction).returning();
    return result;
  }

  // Price history operations
  async getPriceHistory(stockId: string, days = 30): Promise<PriceHistory[]> {
    return await db
      .select()
      .from(priceHistory)
      .where(
        and(
          eq(priceHistory.stockId, stockId),
          sql`timestamp >= NOW() - INTERVAL '${days} days'`
        )
      )
      .orderBy(asc(priceHistory.timestamp));
  }

  async addPriceHistory(priceData: InsertPriceHistory): Promise<PriceHistory> {
    const [result] = await db.insert(priceHistory).values(priceData).returning();
    return result;
  }
}

export class MemStorage implements IStorage {
  private usersMap = new Map<string, User>();
  private stocksMap = new Map<string, Stock>();
  private iposMap = new Map<string, IPO>();
  private portfoliosMap = new Map<string, Portfolio>();
  private holdingsMap = new Map<string, Holding>();
  private ordersMap = new Map<string, Order>();
  private predictionsMap = new Map<string, Prediction>();
  private priceHistoryMap = new Map<string, PriceHistory[]>();

  constructor() {
    this.seedDefaultData();
  }

  private seedDefaultData() {
    const defaultUser: User = {
      id: "demo-user",
      email: "demo@growhike.com",
      firstName: "Harsh",
      lastName: "Trader",
      profileImageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&w=32&h=32&fit=crop&crop=face",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.usersMap.set(defaultUser.id, defaultUser);

    const defaultPortfolio: Portfolio = {
      id: "demo-portfolio",
      userId: defaultUser.id,
      totalValue: "100000.00",
      totalInvested: "0.00",
      dayPnL: "0.00",
      totalPnL: "0.00",
      cash: "100000.00",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.portfoliosMap.set(defaultUser.id, defaultPortfolio);

    const initialStocks: Stock[] = [
      { id: "RELIANCE", symbol: "RELIANCE", name: "Reliance Industries", exchange: "NSE", market: "indian", currency: "INR", currentPrice: "2847.50", previousClose: "2813.25", dayChange: "34.25", dayChangePercent: "1.22", dayHigh: "2856.90", dayLow: "2802.15", volume: 1200000, marketCap: "19200000000000", updatedAt: new Date() },
      { id: "TCS", symbol: "TCS", name: "Tata Consultancy Services", exchange: "NSE", market: "indian", currency: "INR", currentPrice: "3923.15", previousClose: "3954.80", dayChange: "-31.65", dayChangePercent: "-0.80", dayHigh: "3965.20", dayLow: "3915.30", volume: 850000, marketCap: "14500000000000", updatedAt: new Date() },
      { id: "HDFCBANK", symbol: "HDFCBANK", name: "HDFC Bank", exchange: "NSE", market: "indian", currency: "INR", currentPrice: "1642.30", previousClose: "1608.50", dayChange: "33.80", dayChangePercent: "2.10", dayHigh: "1648.75", dayLow: "1605.20", volume: 1800000, marketCap: "12800000000000", updatedAt: new Date() },
      { id: "INFY", symbol: "INFY", name: "Infosys", exchange: "NSE", market: "indian", currency: "INR", currentPrice: "1789.90", previousClose: "1781.05", dayChange: "8.85", dayChangePercent: "0.50", dayHigh: "1795.40", dayLow: "1775.60", volume: 1100000, marketCap: "7400000000000", updatedAt: new Date() },
      { id: "AAPL", symbol: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", market: "international", currency: "USD", currentPrice: "189.43", previousClose: "185.14", dayChange: "4.29", dayChangePercent: "2.32", dayHigh: "190.75", dayLow: "186.20", volume: 52000000, marketCap: "2950000000000", updatedAt: new Date() },
      { id: "MSFT", symbol: "MSFT", name: "Microsoft Corporation", exchange: "NASDAQ", market: "international", currency: "USD", currentPrice: "378.85", previousClose: "380.37", dayChange: "-1.52", dayChangePercent: "-0.40", dayHigh: "382.15", dayLow: "376.90", volume: 24500000, marketCap: "2810000000000", updatedAt: new Date() },
      { id: "NVDA", symbol: "NVDA", name: "NVIDIA Corporation", exchange: "NASDAQ", market: "international", currency: "USD", currentPrice: "128.50", previousClose: "124.10", dayChange: "4.40", dayChangePercent: "3.55", dayHigh: "130.20", dayLow: "123.80", volume: 64000000, marketCap: "3150000000000", updatedAt: new Date() },
      { id: "TSLA", symbol: "TSLA", name: "Tesla Inc.", exchange: "NASDAQ", market: "international", currency: "USD", currentPrice: "248.97", previousClose: "241.19", dayChange: "7.78", dayChangePercent: "3.23", dayHigh: "252.40", dayLow: "243.15", volume: 68500000, marketCap: "790000000000", updatedAt: new Date() },
    ];
    for (const stock of initialStocks) {
      this.stocksMap.set(stock.id, stock);
    }

    const initialIPOs: IPO[] = [
      { id: "xyz-tech", name: "XYZ Tech Solutions", priceRangeLow: "450.00", priceRangeHigh: "500.00", openDate: new Date("2025-01-15"), closeDate: new Date("2025-01-17"), listingDate: new Date("2025-01-20"), market: "indian", type: "mainboard", gmp: "65.00", gmpPercent: "13.00", status: "upcoming", createdAt: new Date() },
      { id: "abc-pharma", name: "ABC Pharma Ltd.", priceRangeLow: "280.00", priceRangeHigh: "320.00", openDate: new Date("2025-01-20"), closeDate: new Date("2025-01-22"), listingDate: new Date("2025-01-25"), market: "indian", type: "sme", gmp: "-10.00", gmpPercent: "-3.13", status: "upcoming", createdAt: new Date() },
      { id: "ai-robotics", name: "Apex AI Robotics", priceRangeLow: "120.00", priceRangeHigh: "135.00", openDate: new Date("2025-02-01"), closeDate: new Date("2025-02-04"), listingDate: new Date("2025-02-08"), market: "international", type: "mainboard", gmp: "38.00", gmpPercent: "28.15", status: "open", createdAt: new Date() },
    ];
    for (const ipo of initialIPOs) {
      this.iposMap.set(ipo.id, ipo);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.usersMap.get(id) || this.usersMap.get("demo-user");
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const user: User = {
      id: userData.id || `user-${Date.now()}`,
      email: userData.email || null,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.usersMap.set(user.id, user);
    return user;
  }

  async getStocks(market?: string): Promise<Stock[]> {
    const list = Array.from(this.stocksMap.values());
    if (market && market !== 'both') {
      return list.filter(s => s.market === market);
    }
    return list;
  }

  async getStock(id: string): Promise<Stock | undefined> {
    return this.stocksMap.get(id) || Array.from(this.stocksMap.values()).find(s => s.symbol === id);
  }

  async searchStocks(query: string, market?: string): Promise<Stock[]> {
    const q = query.toLowerCase();
    const list = Array.from(this.stocksMap.values()).filter(
      s => s.name.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q)
    );
    if (market && market !== 'both') {
      return list.filter(s => s.market === market);
    }
    return list;
  }

  async upsertStock(stock: InsertStock): Promise<Stock> {
    const existing = this.stocksMap.get(stock.id || stock.symbol);
    const updated: Stock = {
      id: stock.id || stock.symbol,
      symbol: stock.symbol,
      name: stock.name,
      exchange: stock.exchange,
      market: stock.market,
      currency: stock.currency || 'USD',
      currentPrice: stock.currentPrice || null,
      previousClose: stock.previousClose || null,
      dayChange: stock.dayChange || null,
      dayChangePercent: stock.dayChangePercent || null,
      dayHigh: stock.dayHigh || null,
      dayLow: stock.dayLow || null,
      volume: stock.volume || null,
      marketCap: stock.marketCap || null,
      updatedAt: new Date()
    };
    this.stocksMap.set(updated.id, updated);
    return updated;
  }

  async getIPOs(market?: string): Promise<IPO[]> {
    const list = Array.from(this.iposMap.values());
    if (market && market !== 'both') {
      return list.filter(i => i.market === market);
    }
    return list;
  }

  async searchIPOs(query: string, market?: string): Promise<IPO[]> {
    const q = query.toLowerCase();
    const list = Array.from(this.iposMap.values()).filter(i => i.name.toLowerCase().includes(q));
    if (market && market !== 'both') {
      return list.filter(i => i.market === market);
    }
    return list;
  }

  async upsertIPO(ipo: InsertIPO): Promise<IPO> {
    const id = ipo.id || `ipo-${Date.now()}`;
    const updated: IPO = {
      id,
      name: ipo.name,
      priceRangeLow: ipo.priceRangeLow || null,
      priceRangeHigh: ipo.priceRangeHigh || null,
      openDate: ipo.openDate || null,
      closeDate: ipo.closeDate || null,
      listingDate: ipo.listingDate || null,
      market: ipo.market,
      type: ipo.type,
      gmp: ipo.gmp || null,
      gmpPercent: ipo.gmpPercent || null,
      status: ipo.status || 'upcoming',
      createdAt: new Date()
    };
    this.iposMap.set(id, updated);
    return updated;
  }

  async getPortfolio(userId: string): Promise<Portfolio | undefined> {
    return this.portfoliosMap.get(userId) || this.portfoliosMap.get("demo-user");
  }

  async createPortfolio(portfolio: InsertPortfolio): Promise<Portfolio> {
    const res: Portfolio = {
      id: `portfolio-${Date.now()}`,
      userId: portfolio.userId,
      totalValue: portfolio.totalValue || "100000",
      totalInvested: portfolio.totalInvested || "0",
      dayPnL: portfolio.dayPnL || "0",
      totalPnL: portfolio.totalPnL || "0",
      cash: portfolio.cash || "100000",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.portfoliosMap.set(portfolio.userId, res);
    return res;
  }

  async updatePortfolio(id: string, updates: Partial<Portfolio>): Promise<Portfolio> {
    const port = Array.from(this.portfoliosMap.values()).find(p => p.id === id) || this.portfoliosMap.get("demo-user")!;
    const updated = { ...port, ...updates, updatedAt: new Date() };
    this.portfoliosMap.set(updated.userId, updated);
    return updated;
  }

  async getHoldings(portfolioId: string): Promise<Holding[]> {
    return Array.from(this.holdingsMap.values()).filter(h => h.portfolioId === portfolioId);
  }

  async getHolding(portfolioId: string, stockId: string): Promise<Holding | undefined> {
    return Array.from(this.holdingsMap.values()).find(h => h.portfolioId === portfolioId && h.stockId === stockId);
  }

  async upsertHolding(holding: InsertHolding): Promise<Holding> {
    const existing = await this.getHolding(holding.portfolioId, holding.stockId);
    const res: Holding = {
      id: existing ? existing.id : `holding-${Date.now()}`,
      portfolioId: holding.portfolioId,
      stockId: holding.stockId,
      quantity: holding.quantity,
      averagePrice: holding.averagePrice,
      currentValue: holding.currentValue || null,
      pnl: holding.pnl || null,
      pnlPercent: holding.pnlPercent || null,
      createdAt: existing ? existing.createdAt : new Date(),
      updatedAt: new Date()
    };
    this.holdingsMap.set(res.id, res);
    return res;
  }

  async deleteHolding(id: string): Promise<void> {
    this.holdingsMap.delete(id);
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const res: Order = {
      id: `order-${Date.now()}`,
      portfolioId: order.portfolioId,
      stockId: order.stockId,
      type: order.type,
      orderType: order.orderType || 'market',
      quantity: order.quantity,
      price: order.price || null,
      executedPrice: order.executedPrice || null,
      status: order.status || 'executed',
      createdAt: new Date(),
      executedAt: new Date()
    };
    this.ordersMap.set(res.id, res);
    return res;
  }

  async getOrders(portfolioId: string, limit = 50): Promise<Order[]> {
    return Array.from(this.ordersMap.values())
      .filter(o => o.portfolioId === portfolioId)
      .slice(0, limit);
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
    const existing = this.ordersMap.get(id);
    if (!existing) throw new Error("Order not found");
    const updated = { ...existing, ...updates };
    this.ordersMap.set(id, updated);
    return updated;
  }

  async getPredictions(stockId?: string, ipoId?: string): Promise<Prediction[]> {
    const list = Array.from(this.predictionsMap.values());
    if (stockId) return list.filter(p => p.stockId === stockId);
    if (ipoId) return list.filter(p => p.ipoId === ipoId);
    return list;
  }

  async createPrediction(prediction: InsertPrediction): Promise<Prediction> {
    const res: Prediction = {
      id: `pred-${Date.now()}`,
      stockId: prediction.stockId || null,
      ipoId: prediction.ipoId || null,
      type: prediction.type,
      predictionDate: prediction.predictionDate,
      targetPrice: prediction.targetPrice || null,
      confidence: prediction.confidence || null,
      timeframe: prediction.timeframe,
      createdAt: new Date()
    };
    this.predictionsMap.set(res.id, res);
    return res;
  }

  async getPriceHistory(stockId: string, days = 30): Promise<PriceHistory[]> {
    return this.priceHistoryMap.get(stockId) || [];
  }

  async addPriceHistory(priceData: InsertPriceHistory): Promise<PriceHistory> {
    const res: PriceHistory = {
      id: `ph-${Date.now()}`,
      stockId: priceData.stockId,
      timestamp: priceData.timestamp,
      open: priceData.open,
      high: priceData.high,
      low: priceData.low,
      close: priceData.close,
      volume: priceData.volume
    };
    const list = this.priceHistoryMap.get(priceData.stockId) || [];
    list.push(res);
    this.priceHistoryMap.set(priceData.stockId, list);
    return res;
  }
}

import { isDatabaseConfigured } from "./db";

export const storage: IStorage = isDatabaseConfigured ? new DatabaseStorage() : new MemStorage();

