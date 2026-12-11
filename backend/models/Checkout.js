import mongoose from "mongoose";

// A checkout waiting for payment. It becomes a real Order only after Razorpay confirms the payment.
const checkoutSchema = new mongoose.Schema(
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
      fullName: String,
      phone: String,
      street: String,
      city: String,
      state: String,
      pincode: String,
    },
    itemsPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },

    razorpayOrderId: { type: String, index: true },
    // created → (paying) → processing → placed  |  failed  |  refunded (paid but item went out of stock)
    status: { type: String, enum: ["created", "failed", "processing", "placed", "refunded"], default: "created" },
    paymentId: String,
    error: String,
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" }, // the order created after payment
    keep: { type: Boolean, default: false }, // unpaid checkouts are deleted automatically after 2 days
  },
  { timestamps: true }
);

checkoutSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * 24 * 60 * 60, partialFilterExpression: { keep: false } });

export default mongoose.model("Checkout", checkoutSchema);