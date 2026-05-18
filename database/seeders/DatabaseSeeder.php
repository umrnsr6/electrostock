<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Supplier;
use App\Models\Product;
use App\Models\Inventory;
use App\Models\Customer;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\CustomerFeedback;
use App\Models\AiPrediction;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ── 1. Branches (Exactly 2 branches with realistic Pakistani locations) ──────
        $branch1 = Branch::create([
            'name'    => 'ElectroStock - Islamabad Blue Area',
            'address' => 'Plot 12, Blue Area, Sector F-6, Islamabad',
            'phone'   => '051-2821495',
            'is_active' => true,
        ]);
        $branch2 = Branch::create([
            'name'    => 'ElectroStock - Rawalpindi Saddar',
            'address' => 'Shop 45, Canning Road, Saddar, Rawalpindi',
            'phone'   => '051-5563821',
            'is_active' => true,
        ]);

        // ── 2. Users ─────────────────────────────────────────────────────────
        $owner1 = User::create([
            'name'               => 'Muhammad Umair Naseer',
            'email'              => 'umrnsr10@gmail.com',     // ← Owner Gmail
            'password'           => Hash::make('password123'),
            'role'               => 'owner',
            'is_active'          => true,
            'email_verified_at'  => now(),
        ]);

        $owner2 = User::create([
            'name'               => 'Arsalan Ali',
            'email'              => 'arsalanali13@gmail.com',      // ← Owner Gmail
            'password'           => Hash::make('password123'),
            'role'               => 'owner',
            'is_active'          => true,
            'email_verified_at'  => now(),
        ]);

        User::create([
            'name'               => 'Zeeshan Khan',
            'email'              => 'manager.branch1@gmail.com', // Blue Area Manager
            'password'           => Hash::make('password123'),
            'role'               => 'branch_manager',
            'branch_id'          => $branch1->id,
            'is_active'          => true,
            'email_verified_at'  => now(),
        ]);

        User::create([
            'name'               => 'Ayesha Siddiqui',
            'email'              => 'manager.branch2@gmail.com', // Saddar Manager
            'password'           => Hash::make('password123'),
            'role'               => 'branch_manager',
            'branch_id'          => $branch2->id,
            'is_active'          => true,
            'email_verified_at'  => now(),
        ]);

        User::create([
            'name'               => 'Bilal Ahmed',
            'email'              => 'salesstaff1@gmail.com',     // Blue Area Cashier
            'password'           => Hash::make('password123'),
            'role'               => 'sales_staff',
            'branch_id'          => $branch1->id,
            'is_active'          => true,
            'email_verified_at'  => now(),
        ]);

        User::create([
            'name'               => 'Hassan Raza',
            'email'              => 'salesstaff2@gmail.com',     // Saddar Cashier
            'password'           => Hash::make('password123'),
            'role'               => 'sales_staff',
            'branch_id'          => $branch2->id,
            'is_active'          => true,
            'email_verified_at'  => now(),
        ]);

        // ── 3. Categories ────────────────────────────────────────────────────
        $cat1 = Category::create(['name' => 'TV & Home Theater',   'description' => 'Televisions, projectors, home theater systems']);
        $cat2 = Category::create(['name' => 'Mobile Phones',       'description' => 'Smartphones and feature phones']);
        $cat3 = Category::create(['name' => 'Accessories',         'description' => 'Mobile and electronic accessories']);
        $cat4 = Category::create(['name' => 'Computers & Laptops', 'description' => 'Desktop computers, laptops, peripherals']);
        $cat5 = Category::create(['name' => 'Audio',               'description' => 'Headphones, speakers, earbuds']);

        // ── 4. Suppliers ─────────────────────────────────────────────────────
        $sup1 = Supplier::create(['name' => 'Samsung Pakistan Corp', 'contact' => 'Ali Khan',   'email' => 'sales@samsung.com.pk',   'phone' => '021-1117267']);
        $sup2 = Supplier::create(['name' => 'OnePlus North Distrib', 'contact' => 'Sara Ahmed', 'email' => 'orders@oneplusdist.pk',  'phone' => '042-3578901']);
        $sup3 = Supplier::create(['name' => 'Universal Tech Wholesalers', 'contact' => 'Bilal Raza', 'email' => 'bilal@universaltech.pk', 'phone' => '051-5432109']);

        // ── 5. Products (Realistic catalog) ──────────────────────────────────
        $products = [
            ['name' => 'Samsung 55" 4K Smart TV',      'sku' => 'SAM-TV-55-4K',   'category_id' => $cat1->id, 'supplier_id' => $sup1->id, 'price' => 145000, 'cost_price' => 125000, 'brand' => 'Samsung'],
            ['name' => 'Samsung 43" FHD Smart TV',      'sku' => 'SAM-TV-43-FHD',  'category_id' => $cat1->id, 'supplier_id' => $sup1->id, 'price' => 88000,  'cost_price' => 74000,  'brand' => 'Samsung'],
            ['name' => 'OnePlus 12 - 256GB Black',      'sku' => 'OP12-256-BLK',   'category_id' => $cat2->id, 'supplier_id' => $sup2->id, 'price' => 185000, 'cost_price' => 165000, 'brand' => 'OnePlus'],
            ['name' => 'OnePlus 11 - 128GB Green',      'sku' => 'OP11-128-GRN',   'category_id' => $cat2->id, 'supplier_id' => $sup2->id, 'price' => 135000, 'cost_price' => 118000, 'brand' => 'OnePlus'],
            ['name' => 'Samsung Galaxy A54 128GB',      'sku' => 'SAM-A54-128',    'category_id' => $cat2->id, 'supplier_id' => $sup1->id, 'price' => 95000,  'cost_price' => 82000,  'brand' => 'Samsung'],
            ['name' => 'iPhone 15 Pro - 256GB Titanium','sku' => 'IP15P-256-TIT',  'category_id' => $cat2->id, 'supplier_id' => $sup3->id, 'price' => 385000, 'cost_price' => 355000, 'brand' => 'Apple'],
            ['name' => 'USB-C Charging Cable 1m',       'sku' => 'ACC-USBC-1M',    'category_id' => $cat3->id, 'supplier_id' => $sup3->id, 'price' => 1200,   'cost_price' => 500,    'brand' => 'Generic'],
            ['name' => 'Phone Case OnePlus 12 Slim',    'sku' => 'ACC-CASE-OP12',  'category_id' => $cat3->id, 'supplier_id' => $sup3->id, 'price' => 1800,   'cost_price' => 800,    'brand' => 'Generic'],
            ['name' => 'Samsung 65W Duo Fast Charger',  'sku' => 'SAM-CHG-65W',    'category_id' => $cat3->id, 'supplier_id' => $sup1->id, 'price' => 6500,   'cost_price' => 4500,   'brand' => 'Samsung'],
            ['name' => 'Sony WH-1000XM5 Headphones',   'sku' => 'SNY-WH1000XM5',  'category_id' => $cat5->id, 'supplier_id' => $sup3->id, 'price' => 78000,  'cost_price' => 65000,  'brand' => 'Sony'],
            ['name' => 'JBL Flip 6 Waterproof Speaker', 'sku' => 'JBL-FLIP6-BLU',  'category_id' => $cat5->id, 'supplier_id' => $sup3->id, 'price' => 28000,  'cost_price' => 22000,  'brand' => 'JBL'],
            ['name' => 'Dell Inspiron 15 Core i5',      'sku' => 'DELL-INS15-I5',  'category_id' => $cat4->id, 'supplier_id' => $sup3->id, 'price' => 165000, 'cost_price' => 148000, 'brand' => 'Dell'],
            ['name' => 'MacBook Air M2 - 256GB Space',  'sku' => 'APL-MBA-M2-256', 'category_id' => $cat4->id, 'supplier_id' => $sup3->id, 'price' => 295000, 'cost_price' => 268000, 'brand' => 'Apple'],
            ['name' => 'Logitech MX Master 3S Mouse',   'sku' => 'LGT-MXM3S-GRY',  'category_id' => $cat4->id, 'supplier_id' => $sup3->id, 'price' => 24000,  'cost_price' => 18000,  'brand' => 'Logitech'],
            ['name' => 'Xiaomi Redmi Watch 3 Active',   'sku' => 'XIA-RW3-ACT',    'category_id' => $cat3->id, 'supplier_id' => $sup3->id, 'price' => 14500,  'cost_price' => 9500,   'brand' => 'Xiaomi'],
        ];

        $createdProducts = [];
        foreach ($products as $p) {
            $createdProducts[] = Product::create($p + [
                'is_active'   => true,
                'description' => 'Premium-grade quality ' . $p['brand'] . ' product featuring state-of-the-art tech specifications.',
            ]);
        }

        // ── 6. Inventory Levels (Robust stock) ────────────────────────────────
        foreach ($createdProducts as $idx => $product) {
            // Mix stock levels: some standard, some low, some out of stock
            $stock1 = ($idx === 6) ? 2 : (($idx === 10) ? 0 : rand(8, 22)); // ACC-USBC-1M low, JBL Flip 6 out of stock at Branch 1
            $stock2 = ($idx === 12) ? 1 : rand(6, 18);                     // MacBook Air low at Branch 2
            
            Inventory::create([
                'branch_id'     => $branch1->id, 
                'product_id'    => $product->id, 
                'current_stock' => $stock1, 
                'min_stock'     => 4, 
                'max_stock'     => 50
            ]);
            Inventory::create([
                'branch_id'     => $branch2->id, 
                'product_id'    => $product->id, 
                'current_stock' => $stock2, 
                'min_stock'     => 3, 
                'max_stock'     => 40
            ]);
        }

        // ── 7. Customers ─────────────────────────────────────────────────────
        $customers = [
            ['name' => 'Muhammad Ahmed',    'phone' => '0300-5123456', 'email' => 'ahmed.isb@gmail.com'],
            ['name' => 'Amina Mansoor',     'phone' => '0312-6789012', 'email' => 'amina.m@gmail.com'],
            ['name' => 'Zainab Fatima',     'phone' => '0321-4567890', 'email' => 'zainab.f@gmail.com'],
            ['name' => 'Mustafa Kamal',     'phone' => '0333-1122334', 'email' => 'mustafa.k@gmail.com'],
            ['name' => 'Hamza Ali',         'phone' => '0345-9988776', 'email' => 'hamza.ali@gmail.com'],
            ['name' => 'Sidra Batool',      'phone' => '0315-4433221', 'email' => 'sidra.b@gmail.com'],
            ['name' => 'Khurram Shehzad',   'phone' => '0301-8877665', 'email' => 'khurram.s@gmail.com'],
            ['name' => 'Faiza Rehman',      'phone' => '0322-3344556', 'email' => 'faiza.r@gmail.com'],
            ['name' => 'Usman Butt',        'phone' => '0334-5566778', 'email' => 'usman.butt@gmail.com'],
            ['name' => 'Ayesha Lodhi',      'phone' => '0344-1122556', 'email' => 'ayesha.l@gmail.com'],
        ];

        $customerIds = [];
        foreach ($customers as $c) {
            $cust = Customer::create($c);
            $customerIds[] = $cust->id;
        }

        // Add a walk-in placeholder customer ID too
        $walkIn = Customer::create(['name' => 'Walk-in Customer', 'phone' => null, 'email' => null]);
        $customerIds[] = $walkIn->id;

        // ── 8. Historical Sales (Massive 6-Month history for charts & filter tests) ──
        $salesCount = 180; // Large history
        $paymentMethods = ['cash', 'card', 'bank_transfer'];
        $saleStatuses   = ['completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'returned'];
        
        $branch1Users = User::where('branch_id', $branch1->id)->orWhereNull('branch_id')->pluck('id')->toArray();
        $branch2Users = User::where('branch_id', $branch2->id)->orWhereNull('branch_id')->pluck('id')->toArray();

        for ($i = 0; $i < $salesCount; $i++) {
            // Select branch (55% Blue Area, 45% Saddar)
            $branch = rand(0, 100) < 55 ? $branch1 : $branch2;
            $allowedUsers = ($branch->id === $branch1->id) ? $branch1Users : $branch2Users;
            
            $userId   = $allowedUsers[array_rand($allowedUsers)];
            $custId   = $customerIds[array_rand($customerIds)];
            
            // Random timestamp spanning the last 180 days
            $daysAgo = rand(0, 180);
            $hoursAgo = rand(0, 23);
            $minutesAgo = rand(0, 59);
            
            // Set historical date
            $saleDate = now()->subDays($daysAgo)->subHours($hoursAgo)->subMinutes($minutesAgo);
            
            $payment = $paymentMethods[array_rand($paymentMethods)];
            $status  = $saleStatuses[array_rand($saleStatuses)];
            
            // Initiate sale with empty total
            $sale = Sale::create([
                'branch_id'      => $branch->id,
                'user_id'        => $userId,
                'customer_id'    => $custId === $walkIn->id ? null : $custId,
                'total_amount'   => 0,
                'discount'       => rand(0, 10) === 0 ? rand(500, 3000) : 0,
                'tax'            => 0,
                'payment_method' => $payment,
                'status'         => $status,
                'notes'          => rand(0, 20) === 0 ? 'Customer requested standard packing.' : null,
                'sale_date'      => $saleDate,
                'created_at'     => $saleDate,
                'updated_at'     => $saleDate,
            ]);

            // Add 1 to 3 random items inside this sale
            $numItems = rand(1, 3);
            $selectedProducts = array_rand($createdProducts, $numItems);
            if (!is_array($selectedProducts)) {
                $selectedProducts = [$selectedProducts];
            }
            
            $subtotal = 0;
            foreach ($selectedProducts as $prodIdx) {
                $product = $createdProducts[$prodIdx];
                $quantity = rand(1, 2);
                $unitPrice = $product->price;
                $itemDiscount = rand(0, 10) === 0 ? rand(100, 500) : 0;
                
                SaleItem::create([
                    'sale_id'    => $sale->id,
                    'product_id' => $product->id,
                    'quantity'   => $quantity,
                    'unit_price' => $unitPrice,
                    'discount'   => $itemDiscount,
                    'returned_qty' => $status === 'returned' ? $quantity : 0,
                    'created_at' => $saleDate,
                    'updated_at' => $saleDate,
                ]);

                $subtotal += ($unitPrice * $quantity) - $itemDiscount;
            }

            // Finalize total
            $totalAmount = max(0, $subtotal - $sale->discount);
            $sale->update(['total_amount' => $totalAmount]);
        }

        // ── 9. Customer Feedback & Product Reviews ───────────────────────────
        $feedbackPool = [
            [
                'comments' => 'Outstanding display quality! The 4K colors are absolutely gorgeous. Best TV purchase ever.',
                'rating' => 5,
                'sentiments' => ['sentiment' => 'positive', 'score' => 0.95],
            ],
            [
                'comments' => 'Decent sound and excellent picture for the price. Very happy with Samsung.',
                'rating' => 4,
                'sentiments' => ['sentiment' => 'positive', 'score' => 0.85],
            ],
            [
                'comments' => 'The remote stopped responding after a few weeks. The display is good, but build quality of accessories is poor.',
                'rating' => 2,
                'sentiments' => ['sentiment' => 'negative', 'score' => -0.65],
            ],
            [
                'comments' => 'Absolutely amazing performance. Camera is top notch and the screen is super smooth!',
                'rating' => 5,
                'sentiments' => ['sentiment' => 'positive', 'score' => 0.92],
            ],
            [
                'comments' => 'Decent battery backup, but the charging cable was missing from the box. Phone itself is fine.',
                'rating' => 3,
                'sentiments' => ['sentiment' => 'neutral', 'score' => 0.1],
            ],
            [
                'comments' => 'Terrible heating issues and the battery drains very fast. Would avoid this one.',
                'rating' => 1,
                'sentiments' => ['sentiment' => 'negative', 'score' => -0.85],
            ],
            [
                'comments' => 'Great sound profile and best noise cancellation in the market. Very comfortable to wear for hours.',
                'rating' => 5,
                'sentiments' => ['sentiment' => 'positive', 'score' => 0.96],
            ],
            [
                'comments' => 'Incredible battery life but the charging is painfully slow. Sound quality is standard.',
                'rating' => 3,
                'sentiments' => ['sentiment' => 'neutral', 'score' => 0.05],
            ],
            [
                'comments' => 'The wire broke in just three days. Extremely cheap material. Do not buy!',
                'rating' => 1,
                'sentiments' => ['sentiment' => 'negative', 'score' => -0.91],
            ],
            [
                'comments' => 'Excellent laptop for software development. The screen is great and battery lasts a full work day.',
                'rating' => 5,
                'sentiments' => ['sentiment' => 'positive', 'score' => 0.91],
            ],
            [
                'comments' => 'Runs very hot when playing games and fans are extremely loud. Performance is decent.',
                'rating' => 3,
                'sentiments' => ['sentiment' => 'neutral', 'score' => -0.15],
            ],
            [
                'comments' => 'Perfect mouse for productivity. The scroll wheel is pure magic and hand fatigue is gone.',
                'rating' => 5,
                'sentiments' => ['sentiment' => 'positive', 'score' => 0.94],
            ],
        ];

        // Seed random reviews across our catalog
        foreach ($feedbackPool as $fb) {
            $product = $createdProducts[array_rand($createdProducts)];
            $customer = $customerIds[array_rand($customerIds)];
            
            CustomerFeedback::create([
                'product_id'  => $product->id,
                'customer_id' => $customer === $walkIn->id ? null : $customer,
                'user_id'     => $branch1Users[array_rand($branch1Users)],
                'rating'      => $fb['rating'],
                'comments'    => $fb['comments'],
                'sentiments'  => $fb['sentiments'],
            ]);
        }

        // ── 10. AI Predictions (Demand Forecasting & Cross-Selling Pairs) ──
        foreach ($createdProducts as $prod) {
            // Seed Demand Forecasts for Branch 1
            AiPrediction::create([
                'product_id' => $prod->id,
                'branch_id'  => $branch1->id,
                'type'       => 'demand_forecast',
                'results'    => [
                    'product_name'     => $prod->name,
                    'forecast_30_days' => rand(15, 60),
                    'average_daily'    => round(rand(5, 20) / 10, 2),
                    'confidence'       => 0.72 + (rand(0, 15) / 100),
                ],
                'confidence' => 0.72 + (rand(0, 15) / 100),
                'predicted_at' => now(),
            ]);

            // Seed Demand Forecasts for Branch 2
            AiPrediction::create([
                'product_id' => $prod->id,
                'branch_id'  => $branch2->id,
                'type'       => 'demand_forecast',
                'results'    => [
                    'product_name'     => $prod->name,
                    'forecast_30_days' => rand(8, 40),
                    'average_daily'    => round(rand(3, 15) / 10, 2),
                    'confidence'       => 0.65 + (rand(0, 20) / 100),
                ],
                'confidence' => 0.65 + (rand(0, 20) / 100),
                'predicted_at' => now(),
            ]);
        }

        // Seed Cross-sell association pairs (Apriori rules)
        $crossSellPairs = [
            [$createdProducts[2]->id, $createdProducts[7]->id], // OnePlus 12 + Charger
            [$createdProducts[3]->id, $createdProducts[7]->id], // OnePlus 11 + Case
            [$createdProducts[11]->id, $createdProducts[13]->id], // Dell Laptop + Logitech Mouse
            [$createdProducts[0]->id, $createdProducts[6]->id], // Samsung TV + USB Cable
            [$createdProducts[5]->id, $createdProducts[8]->id], // iPhone 15 + Fast Charger
        ];

        foreach ($crossSellPairs as $pair) {
            $p1 = Product::find($pair[0]);
            $p2 = Product::find($pair[1]);
            
            if ($p1 && $p2) {
                AiPrediction::create([
                    'product_id' => $p1->id,
                    'branch_id'  => null,
                    'type'       => 'cross_sell',
                    'results'    => [
                        'product_1'      => $p1->id,
                        'product_1_name' => $p1->name,
                        'product_2'      => $p2->id,
                        'product_2_name' => $p2->name,
                        'frequency'      => rand(8, 25),
                        'confidence'     => 0.75 + (rand(0, 15) / 100),
                    ],
                    'confidence' => 0.75 + (rand(0, 15) / 100),
                    'predicted_at' => now(),
                ]);
            }
        }

        // ── Seed Completed summary ───────────────────────────────────────────
        $this->command->info('');
        $this->command->info('✅ ElectroStock realistic data seeded successfully!');
        $this->command->info('');
        $this->command->info('🏪 2 Branches created:');
        $this->command->info('   - ' . $branch1->name . ' (Blue Area, Islamabad)');
        $this->command->info('   - ' . $branch2->name . ' (Saddar, Rawalpindi)');
        $this->command->info('');
        $this->command->info('👥 Pre-verified accounts (password123):');
        $this->command->info('   umrnsr10@gmail.com       (Owner)');
        $this->command->info('   arsalanali13@gmail.com   (Owner)');
        $this->command->info('   manager.branch1@gmail.com (Blue Area Mgr)');
        $this->command->info('   manager.branch2@gmail.com (Saddar Mgr)');
        $this->command->info('');
        $this->command->info('📈 180 Completed & Returned transactions seeded across 6 months.');
        $this->command->info('🤖 AI predictions & product reviews successfully populated.');
        $this->command->info('');
    }
}
