/**
 * Lakshya 2026 - Test Transaction Seeder
 * -------------------------------------------------------------
 * This script seeds 8 test transactions and orders into the local/UAT DB
 * so the security auditor can test the Dual Inquiry API, receipt rendering,
 * and transaction database without needing to manually generate carts.
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import Order from '../models/Order.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';

dotenv.config();

const TEST_EMAIL = 'auditor@lakshya.space';

async function seedTestTransactions() {
  try {
    console.log('Connecting to MongoDB...');
    await connectDB();
    console.log('Connected.');

    // Prepare Auditor User
    let auditor = await User.findOne({ email: TEST_EMAIL });
    if (!auditor) {
        console.log('Creating Test Auditor User...');
        auditor = await User.create({
            name: 'Security Auditor',
            email: TEST_EMAIL,
            passwordHash: bcrypt.hashSync('AuditorPassword123!', 10),
            role: 'participant',
            phone: '9999999999',
            college: 'LDCE',
            branch: 'IT',
            year: '4th Year',
            gender: 'Other',
            isVerified: true
        });
        console.log(`Created tester account -> Email: ${TEST_EMAIL} | Password: AuditorPassword123!`);
    } else {
        console.log(`Auditor User already exists: ${TEST_EMAIL}`);
    }

    const testAmounts = [200, 500, 700, 1100, 300, 800, 1500, 2000];

    console.log(`Seeding ${testAmounts.length} test transactions...`);

    let count = 0;
    for (let i = 0; i < testAmounts.length; i++) {
        const orderId = `order_test_${Date.now()}_${i}`;
        const razorpayOrderId = `order_rzp_${Math.random().toString(36).substr(2, 9)}`;
        const amount = testAmounts[i];

        // Ensure idempotency for tests
        const existingOrder = await Order.findOne({ orderId });
        if (!existingOrder) {
            await Order.create({
                orderId: orderId,
                userId: auditor._id,
                itemsSnapshot: [
                    { eventId: `evt_${i}`, eventTitle: `Test Event ${i}`, registrationMode: 'individual', memberCount: 1, pricingMode: 'fixed', unitAmount: amount, subtotal: amount, currency: 'INR' }
                ],
                totalAmount: amount,
                status: 'payment_initiated', // Simulates pending payment state waiting for Razorpay
                razorpayOrderId: razorpayOrderId,
                gatewayName: 'razorpay'
            });

            await Transaction.create({
                transaction_id: `txn_${Date.now()}_${i}`,
                razorpay_order_id: razorpayOrderId,
                amount: amount,
                currency: 'INR',
                status: 'PENDING',
                user_id: auditor._id,
                event_ids: [new mongoose.Types.ObjectId()] // dummy event id
            });

            count++;
        }
    }

    console.log(`Successfully seeded ${count} Transactions and Orders.`);

    console.log('\n======================================================');
    console.log('UAT/AUDIT TESTING CREDENTIALS');
    console.log('======================================================');
    console.log(`Login URL: http://localhost:5173/login`);
    console.log(`Email:     ${TEST_EMAIL}`);
    console.log(`Password:  AuditorPassword123!`);
    console.log('======================================================\n');
    
  } catch (error) {
    console.error('Error seeding test transactions', error);
  } finally {
    process.exit(0);
  }
}

seedTestTransactions();
