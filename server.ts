/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { PDFEngine } from './src/pdfEngine.js';

// Setup database path
const DB_PATH = path.join(process.cwd(), 'src', 'db.json');

// Ensure db exists
if (!fs.existsSync(DB_PATH)) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify({
    users: [
      {
        id: "u1",
        email: "admin@docx.com",
        password: "Dx_#Admin_!S3cur3_2026_9x",
        isAdmin: true,
        plan: "pro",
        dailyUsageLimit: 1000,
        usageToday: 0,
        usageCount: 12,
        stripeCustomerId: "cus_admin123",
        createdAt: "2026-06-01T00:00:00.000Z"
      },
      {
        id: "u2",
        email: "user@docx.com",
        password: "user123",
        isAdmin: false,
        plan: "free",
        dailyUsageLimit: 5,
        usageToday: 2,
        usageCount: 8,
        stripeCustomerId: "cus_user123",
        createdAt: "2026-06-15T12:00:00.000Z"
      }
    ],
    usageLogs: [
      {
        id: "l1",
        userId: "u2",
        userEmail: "user@docx.com",
        action: "merge",
        timestamp: "2026-06-23T10:14:00.000Z",
        fileName: "merged_invoice.pdf",
        fileSize: 142030
      },
      {
        id: "l2",
        userId: "u2",
        userEmail: "user@docx.com",
        action: "compress",
        timestamp: "2026-06-23T14:25:00.000Z",
        fileName: "annual_report_compressed.pdf",
        fileSize: 1204020
      },
      {
        id: "l3",
        userId: "u1",
        userEmail: "admin@docx.com",
        action: "pdf-to-image",
        timestamp: "2026-06-24T01:30:00.000Z",
        fileName: "presentation_page1.png",
        fileSize: 850400
      }
    ],
    settings: {
      freeTierLimit: 5,
      proTierLimit: 1000,
      proPrice: 2
    }
  }, null, 2));
}

// DB Helpers
function readDB() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read database, returning empty default', error);
    return {
      users: [],
      usageLogs: [],
      settings: { freeTierLimit: 5, proTierLimit: 1000, proPrice: 2 }
    };
  }
}

function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write database', error);
  }
}

// Reset daily limit helper
function resetUserDailyLimitIfNeeded(user: any, settings: any) {
  const todayStr = new Date().toISOString().split('T')[0];
  if (user.lastResetDate !== todayStr) {
    user.usageToday = 0;
    user.lastResetDate = todayStr;
    user.dailyUsageLimit = user.plan === 'pro' ? settings.proTierLimit : settings.freeTierLimit;
    return true;
  }
  return false;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set generous limit for Base64 document uploads
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Authenticate middleware
  const authenticateUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header is missing' });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) {
      return res.status(401).json({ error: 'Auth token is empty' });
    }

    const db = readDB();
    const userId = token.replace('token_', '');
    const user = db.users.find((u: any) => u.id === userId);

    if (!user) {
      return res.status(401).json({ error: 'Invalid auth token or user session' });
    }

    // Reset usage limit if date has changed
    const updated = resetUserDailyLimitIfNeeded(user, db.settings);
    if (updated) {
      writeDB(db);
    }

    // Attach user to request
    (req as any).user = user;
    next();
  };

  // Admin authorization middleware
  const authorizeAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = (req as any).user;
    if (!user || !user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  };

  // --- API ROUTES ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = readDB();
    const existing = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'User with this email already registered' });
    }

    const newUser = {
      id: `u_${Date.now()}`,
      email: email.toLowerCase(),
      password: password, // Simple plain text password for sandbox demonstration
      isAdmin: false,
      plan: 'free',
      dailyUsageLimit: db.settings.freeTierLimit,
      usageToday: 0,
      usageCount: 0,
      stripeCustomerId: `cus_${Math.random().toString(36).substring(2, 10)}`,
      lastResetDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    writeDB(db);

    // Return session details
    const token = `token_${newUser.id}`;
    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json({ user: userWithoutPassword, token });
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = readDB();
    const user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.password !== password) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Reset daily limits if new day
    resetUserDailyLimitIfNeeded(user, db.settings);
    writeDB(db);

    const token = `token_${user.id}`;
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword, token });
  });

  // Auth: Me
  app.get('/api/auth/me', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // --- BILLING / SUBSCRIPTIONS ---

  // Upgrade Plan
  app.post('/api/billing/subscribe', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const db = readDB();
    const dbUser = db.users.find((u: any) => u.id === user.id);

    if (!dbUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    dbUser.plan = 'pro';
    dbUser.dailyUsageLimit = db.settings.proTierLimit;
    dbUser.stripeCustomerId = dbUser.stripeCustomerId || `cus_${Math.random().toString(36).substring(2, 10)}`;
    
    // Reset limits for the new plan
    const todayStr = new Date().toISOString().split('T')[0];
    dbUser.usageToday = 0;
    dbUser.lastResetDate = todayStr;

    // Log the upgrade action
    db.usageLogs.push({
      id: `l_${Date.now()}`,
      userId: dbUser.id,
      userEmail: dbUser.email,
      action: 'subscribe',
      timestamp: new Date().toISOString(),
      fileName: 'Subscription upgraded to Pro Plan',
      fileSize: 0
    });

    writeDB(db);

    const { password: _, ...userWithoutPassword } = dbUser;
    res.json({ success: true, message: 'Successfully upgraded to Pro Plan!', user: userWithoutPassword });
  });

  // Cancel Subscription
  app.post('/api/billing/cancel', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const db = readDB();
    const dbUser = db.users.find((u: any) => u.id === user.id);

    if (!dbUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    dbUser.plan = 'free';
    dbUser.dailyUsageLimit = db.settings.freeTierLimit;
    
    // Log cancellation
    db.usageLogs.push({
      id: `l_${Date.now()}`,
      userId: dbUser.id,
      userEmail: dbUser.email,
      action: 'cancel',
      timestamp: new Date().toISOString(),
      fileName: 'Subscription cancelled',
      fileSize: 0
    });

    writeDB(db);

    const { password: _, ...userWithoutPassword } = dbUser;
    res.json({ success: true, message: 'Successfully returned to Free plan.', user: userWithoutPassword });
  });

  // --- USAGE TRACKING ---

  // Get current user usage & logs
  app.get('/api/usage/stats', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const db = readDB();
    const logs = db.usageLogs
      .filter((log: any) => log.userId === user.id)
      .sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      plan: user.plan,
      usageToday: user.usageToday,
      dailyUsageLimit: user.dailyUsageLimit,
      usageCount: user.usageCount,
      logs: logs.slice(0, 50) // Return last 50 logs
    });
  });

  // Log client-side tool action (like PDF to Image, which runs in client canvas)
  app.post('/api/usage/log', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const { action, fileName, fileSize } = req.body;

    if (!action) {
      return res.status(400).json({ error: 'Action type is required' });
    }

    const db = readDB();
    const dbUser = db.users.find((u: any) => u.id === user.id);

    if (!dbUser) {
      return res.status(444).json({ error: 'User not found' });
    }

    // Reset limit check
    resetUserDailyLimitIfNeeded(dbUser, db.settings);

    // Strict quota check
    if (dbUser.usageToday >= dbUser.dailyUsageLimit) {
      return res.status(403).json({ error: 'Daily conversion quota reached. Please upgrade to Pro.' });
    }

    // Log action
    dbUser.usageToday += 1;
    dbUser.usageCount += 1;

    const logEntry = {
      id: `l_${Date.now()}`,
      userId: dbUser.id,
      userEmail: dbUser.email,
      action,
      timestamp: new Date().toISOString(),
      fileName: fileName || 'Document',
      fileSize: fileSize || 0
    };

    db.usageLogs.push(logEntry);
    writeDB(db);

    res.json({ success: true, usageToday: dbUser.usageToday, dailyUsageLimit: dbUser.dailyUsageLimit });
  });

  // --- PDF TOOLS ENDPOINTS ---

  // Check quota helper
  const verifyQuota = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = (req as any).user;
    const db = readDB();
    const dbUser = db.users.find((u: any) => u.id === user.id);

    if (!dbUser) {
      return res.status(404).json({ error: 'User session not found' });
    }

    resetUserDailyLimitIfNeeded(dbUser, db.settings);

    if (dbUser.usageToday >= dbUser.dailyUsageLimit) {
      return res.status(403).json({
        error: 'Daily conversion quota reached. Please upgrade to Pro for unlimited document conversions.'
      });
    }

    (req as any).dbUser = dbUser;
    (req as any).db = db;
    next();
  };

  // Helper to complete usage tracking after successful PDF processing
  const completeAction = (db: any, dbUser: any, action: string, fileName: string, fileSize: number) => {
    dbUser.usageToday += 1;
    dbUser.usageCount += 1;

    db.usageLogs.push({
      id: `l_${Date.now()}`,
      userId: dbUser.id,
      userEmail: dbUser.email,
      action,
      timestamp: new Date().toISOString(),
      fileName,
      fileSize
    });

    writeDB(db);
  };

  // Merge PDFs
  app.post('/api/pdf/merge', authenticateUser, verifyQuota, async (req, res) => {
    const { files, fileName } = req.body;
    if (!files || !Array.isArray(files) || files.length < 2) {
      return res.status(400).json({ error: 'Please provide at least 2 PDF files to merge.' });
    }

    const db = (req as any).db;
    const dbUser = (req as any).dbUser;

    try {
      const mergedBase64 = await PDFEngine.mergePDFs(files);
      const approxSize = Math.round((mergedBase64.length * 3) / 4);

      completeAction(db, dbUser, 'merge', fileName || 'merged_document.pdf', approxSize);

      res.json({
        success: true,
        fileName: fileName || 'merged_document.pdf',
        pdfBase64: mergedBase64,
        size: approxSize
      });
    } catch (error: any) {
      console.error('Merge Error:', error);
      res.status(500).json({ error: error.message || 'Failed to merge PDFs' });
    }
  });

  // Split PDF
  app.post('/api/pdf/split', authenticateUser, verifyQuota, async (req, res) => {
    const { file, pages, fileName } = req.body;
    if (!file || !pages || !Array.isArray(pages) || pages.length === 0) {
      return res.status(400).json({ error: 'Please provide a PDF file and specific page numbers to extract.' });
    }

    const db = (req as any).db;
    const dbUser = (req as any).dbUser;

    try {
      const splitBase64 = await PDFEngine.splitPDF(file, pages);
      const approxSize = Math.round((splitBase64.length * 3) / 4);

      completeAction(db, dbUser, 'split', fileName || 'split_document.pdf', approxSize);

      res.json({
        success: true,
        fileName: fileName || 'split_document.pdf',
        pdfBase64: splitBase64,
        size: approxSize
      });
    } catch (error: any) {
      console.error('Split Error:', error);
      res.status(500).json({ error: error.message || 'Failed to extract PDF pages' });
    }
  });

  // Compress PDF
  app.post('/api/pdf/compress', authenticateUser, verifyQuota, async (req, res) => {
    const { file, fileName } = req.body;
    if (!file) {
      return res.status(400).json({ error: 'Please provide a PDF file to compress.' });
    }

    const db = (req as any).db;
    const dbUser = (req as any).dbUser;

    try {
      const compressedBase64 = await PDFEngine.compressPDF(file);
      const approxSize = Math.round((compressedBase64.length * 3) / 4);

      completeAction(db, dbUser, 'compress', fileName || 'compressed_document.pdf', approxSize);

      res.json({
        success: true,
        fileName: fileName || 'compressed_document.pdf',
        pdfBase64: compressedBase64,
        size: approxSize
      });
    } catch (error: any) {
      console.error('Compression Error:', error);
      res.status(500).json({ error: error.message || 'Failed to compress PDF' });
    }
  });

  // Image to PDF
  app.post('/api/pdf/image-to-pdf', authenticateUser, verifyQuota, async (req, res) => {
    const { images, fileName } = req.body;
    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({ error: 'Please provide at least 1 image to convert.' });
    }

    const db = (req as any).db;
    const dbUser = (req as any).dbUser;

    try {
      const pdfBase64 = await PDFEngine.imagesToPDF(images);
      const approxSize = Math.round((pdfBase64.length * 3) / 4);

      completeAction(db, dbUser, 'image-to-pdf', fileName || 'images_converted.pdf', approxSize);

      res.json({
        success: true,
        fileName: fileName || 'images_converted.pdf',
        pdfBase64: pdfBase64,
        size: approxSize
      });
    } catch (error: any) {
      console.error('Image to PDF Error:', error);
      res.status(500).json({ error: error.message || 'Failed to convert images to PDF' });
    }
  });

  // Inspect PDF Info
  app.post('/api/pdf/info', authenticateUser, async (req, res) => {
    const { file } = req.body;
    if (!file) {
      return res.status(400).json({ error: 'Please provide a PDF file' });
    }

    try {
      const info = await PDFEngine.getPDFInfo(file);
      res.json(info);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to inspect PDF' });
    }
  });

  // --- ADMIN PANEL ENDPOINTS ---

  // Get Admin stats & aggregate records
  app.get('/api/admin/stats', authenticateUser, authorizeAdmin, (req, res) => {
    const db = readDB();
    const users = db.users;
    const logs = db.usageLogs;

    // Aggregates
    const totalUsers = users.length;
    const totalConversions = logs.filter((l: any) => !['subscribe', 'cancel'].includes(l.action)).length;
    const proUsers = users.filter((u: any) => u.plan === 'pro').length;
    
    // Revenue simulation (Pro users * Price)
    const simulatedMonthlyRevenue = proUsers * db.settings.proPrice;

    // Count of actions by tool
    const toolCounts: Record<string, number> = {
      merge: 0,
      split: 0,
      compress: 0,
      'pdf-to-image': 0,
      'image-to-pdf': 0
    };

    logs.forEach((log: any) => {
      if (toolCounts[log.action] !== undefined) {
        toolCounts[log.action] += 1;
      }
    });

    // Conversions today
    const todayStr = new Date().toISOString().split('T')[0];
    const conversionsToday = logs.filter((l: any) => 
      l.timestamp.startsWith(todayStr) && !['subscribe', 'cancel'].includes(l.action)
    ).length;

    res.json({
      totalUsers,
      totalConversions,
      proUsers,
      simulatedMonthlyRevenue,
      toolCounts,
      conversionsToday,
      settings: db.settings
    });
  });

  // View users list
  app.get('/api/admin/users', authenticateUser, authorizeAdmin, (req, res) => {
    const db = readDB();
    // Return users list without password for privacy/security
    const cleanUsers = db.users.map(({ password, ...u }: any) => u);
    res.json(cleanUsers);
  });

  // View logs list
  app.get('/api/admin/logs', authenticateUser, authorizeAdmin, (req, res) => {
    const db = readDB();
    // Sort logs descending by timestamp
    const sortedLogs = db.usageLogs.sort((a: any, b: any) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    res.json(sortedLogs);
  });

  // Update Settings
  app.post('/api/admin/settings', authenticateUser, authorizeAdmin, (req, res) => {
    const { freeTierLimit, proTierLimit, proPrice } = req.body;
    const db = readDB();

    if (freeTierLimit !== undefined) db.settings.freeTierLimit = Number(freeTierLimit);
    if (proTierLimit !== undefined) db.settings.proTierLimit = Number(proTierLimit);
    if (proPrice !== undefined) db.settings.proPrice = Number(proPrice);

    writeDB(db);
    res.json({ success: true, message: 'Settings updated successfully', settings: db.settings });
  });

  // Edit specific user plan
  app.post('/api/admin/users/:userId/plan', authenticateUser, authorizeAdmin, (req, res) => {
    const { userId } = req.params;
    const { plan } = req.body;

    if (!['free', 'pro'].includes(plan)) {
      return res.status(400).json({ error: 'Invalid plan type' });
    }

    const db = readDB();
    const dbUser = db.users.find((u: any) => u.id === userId);

    if (!dbUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    dbUser.plan = plan;
    dbUser.dailyUsageLimit = plan === 'pro' ? db.settings.proTierLimit : db.settings.freeTierLimit;
    
    // Log the manual change
    db.usageLogs.push({
      id: `l_${Date.now()}`,
      userId: dbUser.id,
      userEmail: dbUser.email,
      action: plan === 'pro' ? 'subscribe' : 'cancel',
      timestamp: new Date().toISOString(),
      fileName: `Plan manually set to ${plan} by Admin`,
      fileSize: 0
    });

    writeDB(db);
    res.json({ success: true, message: `User plan upgraded to ${plan}`, userId });
  });

  // Delete user
  app.delete('/api/admin/users/:userId', authenticateUser, authorizeAdmin, (req, res) => {
    const { userId } = req.params;
    const db = readDB();
    const index = db.users.findIndex((u: any) => u.id === userId);

    if (index === -1) {
      return res.status(404).json({ error: 'User not found' });
    }

    const email = db.users[index].email;
    db.users.splice(index, 1);
    
    // Cleanup usage logs
    db.usageLogs = db.usageLogs.filter((log: any) => log.userId !== userId);

    writeDB(db);
    res.json({ success: true, message: `User ${email} deleted successfully` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Server failed to start:', error);
});
