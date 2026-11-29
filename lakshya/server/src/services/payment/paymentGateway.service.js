/**
 * Lakshya 2026 – Payment Gateway Strategy Router
 * ---------------------------------------------------------------
 * Reads PAYMENT_PROVIDER env var to select the active provider.
 * Valid values: 'razorpay' | 'mock'
 *
 * Defaults to 'mock' so no money is ever moved unless explicitly configured.
 */

import * as razorpayProvider from './providers/razorpayProvider.js';

/**
 * Mock provider: used in dev / for free events flow testing.
 */
const mockProvider = {
  providerName: 'mock',
  createRazorpayOrder: null,
};

const providers = {
  mock: mockProvider,
  razorpay: razorpayProvider,
};

const getActiveProvider = () => {
  const providerKey = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();
  return providers[providerKey] || mockProvider;
};

export const providerName = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();

export const createRazorpayOrder = (order) => {
  const provider = getActiveProvider();
  return provider.createRazorpayOrder ? provider.createRazorpayOrder(order) : null;
};

export const verifyPaymentSignature = (...args) => razorpayProvider.verifyPaymentSignature(...args);
export const verifyWebhookSignature = (...args) => razorpayProvider.verifyWebhookSignature(...args);

export const fetchPaymentDetails = (...args) => {
  const provider = getActiveProvider();
  return provider.fetchPaymentDetails ? provider.fetchPaymentDetails(...args) : null;
};

export const fetchPaymentsByOrderId = (...args) => {
  const provider = getActiveProvider();
  return provider.fetchPaymentsByOrderId ? provider.fetchPaymentsByOrderId(...args) : null;
};
