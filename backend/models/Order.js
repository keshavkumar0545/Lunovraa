import mongoose from "mongoose";

export const ORDER_STATUSES = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
export const PAYMENT_STATUSES = ["Pending", "Paid", "Failed", "Refunded"];
export const REQUEST_KINDS = ["Cancel", "Return"];
export const REQUEST_STATUSES = ["Pending", "Processing", "Approved", "Rejected"];

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        image: String,
        price: Number,
        qty: Number,
      },
    ],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },

    // Prices (always calculated on the server). Delivery is free.
    itemsPrice: { type: Number, required: true },
    deliveryCharge: { type: Number, default: 0 },
    totalPrice: { type: Number, required: true },

    // Payment (new orders are always UPI via Razorpay and already paid; "COD" is kept only for old orders)
    paymentMethod: { type: String, enum: ["COD", "UPI"], default: "UPI" },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "Pending" },
    payment: {
      gatewayOrderId: String, // Razorpay order id (order_...)
      paymentId: String,      // Razorpay payment id (pay_...)
      mode: String,           // upi
      vpa: String,            // customer's UPI ID, if Razorpay shares it
      error: String,
      paidAt: Date,
      refundId: String,       // Razorpay refund id (rfnd_...)
      refundedAt: Date,
    },

    // Cancellation / return asked for by the customer. The admin approves or rejects it;
    // approving refunds the payment through Razorpay.
    request: {
      kind: { type: String, enum: REQUEST_KINDS },
      status: { type: String, enum: REQUEST_STATUSES }, // "Processing" = approval (refund) in progress
      reason: String,
      details: String,
      requestedAt: Date,
      decidedAt: Date,
      adminNote: String,
      refundAmount: Number,
    },

    // Order tracking
    status: { type: String, enum: ORDER_STATUSES, default: "Pending" },
    statusHistory: [
      {
        status: String,
        note: String,
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

orderSchema.index({ "payment.gatewayOrderId": 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ "request.status": 1, "request.requestedAt": -1 });

export default mongoose.model("Order", orderSchema);
