<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BranchController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\PurchaseOrderController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\StockTransferController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\CustomerFeedbackController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\ReceiptController;

// ── Public ────────────────────────────────────────────────────────────────────
Route::prefix('auth')->group(function () {
    Route::post('/login',               [AuthController::class, 'login']);
    Route::post('/register',            [AuthController::class, 'register']);
    Route::post('/resend-verification', [AuthController::class, 'resendVerification']);
});

Route::get('/branches', [BranchController::class, 'index']); // For registration dropdown

Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

// ── Authenticated ─────────────────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::post('/logout',  [AuthController::class, 'logout']);
        Route::get('/me',       [AuthController::class, 'me']);
        Route::put('/profile',  [AuthController::class, 'updateProfile']);
        Route::put('/password', [AuthController::class, 'changePassword']);
    });

    // Dashboard — scoped inside controller by role
    Route::get('/dashboard',                 [DashboardController::class, 'index']);
    Route::get('/dashboard/branch/{branch}', [DashboardController::class, 'branchDashboard']);

    // ── OWNER ONLY ────────────────────────────────────────────────────────────
    Route::middleware('role:owner')->group(function () {
        // User management (full CRUD including delete)
        Route::get('/users',          [UserController::class, 'index']);
        Route::post('/users',         [UserController::class, 'store']);
        Route::get('/users/{user}',   [UserController::class, 'show']);
        Route::put('/users/{user}',   [UserController::class, 'update']);
        Route::delete('/users/{user}',[UserController::class, 'destroy']);   // FIX #5

        // Branch management
        Route::post('/branches',            [BranchController::class, 'store']);
        Route::put('/branches/{branch}',    [BranchController::class, 'update']);
        Route::delete('/branches/{branch}', [BranchController::class, 'destroy']);

        // Consolidated/cross-branch reports
        Route::get('/reports/consolidated',      [ReportController::class, 'consolidated']);
        Route::get('/reports/branch-comparison', [ReportController::class, 'branchComparison']);
        Route::get('/reports/profitability',     [ReportController::class, 'profitability']);

        // All AI insights (owner sees all branches)
        Route::get('/ai/performance-insights', [AiController::class, 'performanceInsights']);
        Route::get('/ai/demand-forecast',      [AiController::class, 'demandForecast']);
        Route::get('/ai/cross-sell',           [AiController::class, 'crossSell']);
        Route::get('/ai/feedback-analysis',    [AiController::class, 'feedbackAnalysis']);
        Route::post('/ai/train',               [AiController::class, 'triggerTraining']);
    });

    // ── OWNER + BRANCH_MANAGER ────────────────────────────────────────────────
    Route::middleware('role:branch_manager')->group(function () {

        // Products — manager can add/edit for their branch (FIX #4)
        Route::post('/products',             [ProductController::class, 'store']);
        Route::put('/products/{product}',    [ProductController::class, 'update']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);

        // Stock
        Route::post('/inventory/add-stock',      [InventoryController::class, 'addStock']);
        Route::put('/inventory/{inventory}',     [InventoryController::class, 'update']);

        // Stock Transfers — manager initiates/approves for their branch
        Route::post('/stock-transfers',                     [StockTransferController::class, 'store']);
        Route::put('/stock-transfers/{transfer}/approve',   [StockTransferController::class, 'approve']);
        Route::put('/stock-transfers/{transfer}/reject',    [StockTransferController::class, 'reject']);
        Route::put('/stock-transfers/{transfer}/complete',  [StockTransferController::class, 'complete']);

        // Purchase Orders
        Route::post('/purchase-orders',                  [PurchaseOrderController::class, 'store']);
        Route::put('/purchase-orders/{order}/status',    [PurchaseOrderController::class, 'updateStatus']);
        Route::put('/purchase-orders/{order}/receive',   [PurchaseOrderController::class, 'receiveOrder']);

        // Branch-scoped AI insights
        Route::get('/ai/demand-forecast/{branch}', [AiController::class, 'branchForecast']);

        // Branch-scoped reports
        Route::get('/reports/sales',           [ReportController::class, 'sales']);
        Route::get('/reports/inventory',       [ReportController::class, 'inventory']);
        Route::get('/reports/branch/{branch}', [ReportController::class, 'branch']);
        Route::get('/reports/products',        [ReportController::class, 'products']);

        // Suppliers & Categories management
        Route::post('/suppliers',            [SupplierController::class, 'store']);
        Route::put('/suppliers/{supplier}',  [SupplierController::class, 'update']);
        Route::post('/categories',           [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
    });

    // ── ALL ROLES (read-only or scoped by controller) ─────────────────────────

    // Branches
    Route::get('/branches/{branch}', [BranchController::class, 'show']);

    // Products — read for everyone
    Route::get('/products',                [ProductController::class, 'index']);
    Route::get('/products/{product}',      [ProductController::class, 'show']);
    Route::get('/products/barcode/{sku}',  [ProductController::class, 'findByBarcode']);

    // Categories & Suppliers — read for everyone
    Route::get('/categories',            [CategoryController::class, 'index']);
    Route::get('/categories/{category}', [CategoryController::class, 'show']);
    Route::get('/suppliers',             [SupplierController::class, 'index']);
    Route::get('/suppliers/{supplier}',  [SupplierController::class, 'show']);

    // Inventory — read (scoped in controller)
    Route::get('/inventory',               [InventoryController::class, 'index']);
    Route::get('/inventory/branch/{branch}',[InventoryController::class, 'byBranch']);
    Route::get('/inventory/low-stock',     [InventoryController::class, 'lowStock']);

    // Stock Transfers — read (scoped)
    Route::get('/stock-transfers', [StockTransferController::class, 'index']);

    // Sales — all roles (scoped to their branch in controller)
    Route::get('/sales',               [SaleController::class, 'index']);
    Route::post('/sales',              [SaleController::class, 'store']);
    Route::get('/sales/{sale}',        [SaleController::class, 'show']);
    Route::get('/sales/{sale}/receipt',[SaleController::class, 'receipt']);    // FIX #3
    Route::post('/sales/{sale}/return',[SaleController::class, 'processReturn']);

    // Receipt as PDF/print data
    Route::get('/receipt/{sale}',      [ReceiptController::class, 'show']);
    Route::get('/receipt/{sale}/print',[ReceiptController::class, 'printData']);

    // Customers
    Route::get('/customers',          [CustomerController::class, 'index']);
    Route::post('/customers',         [CustomerController::class, 'store']);
    Route::get('/customers/{customer}',[CustomerController::class, 'show']);
    Route::put('/customers/{customer}',[CustomerController::class, 'update']);

    // Purchase Orders — read for all
    Route::get('/purchase-orders',          [PurchaseOrderController::class, 'index']);
    Route::get('/purchase-orders/{order}',  [PurchaseOrderController::class, 'show']);
    Route::get('/purchase-orders/suggestions', [PurchaseOrderController::class, 'suggestions']);

    // Feedback
    Route::get('/feedback',          [CustomerFeedbackController::class, 'index']);
    Route::post('/feedback',         [CustomerFeedbackController::class, 'store']);
    Route::get('/feedback/{feedback}',[CustomerFeedbackController::class, 'show']);
    Route::put('/feedback/{feedback}',[CustomerFeedbackController::class, 'update']);

    // Notifications
    Route::get('/notifications',                     [NotificationController::class, 'index']);
    Route::put('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::put('/notifications/read-all',            [NotificationController::class, 'markAllRead']);
    Route::delete('/notifications/{notification}',   [NotificationController::class, 'destroy']);

    // Reports — export (all roles, scoped)
    Route::get('/reports/export/{type}', [ReportController::class, 'export']);
});
