const express = require("express");
const { waitUntil } = require("@vercel/functions");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const Order = require("../model/order");
const Address = require("../model/address");
const Payment = require("../model/payment");
const User = require("../model/users");
const { sendEmail } = require("../utils/sendEmail");
const {
  orderPlacedEmail,
} = require("../utils/emailTemplates/orderPlacedEmail");
const {
  orderCancelledEmail,
} = require("../utils/emailTemplates/orderCancelledEmail");

// Admin notification
const createAdminNotification = require("../utils/createAdminNotification");
const ADMIN_NOTIFICATION_TYPES = require("../constants/adminNotificationTypes");
const { generateInvoicePdf } = require("../utils/generateInvoicePdf");

// ! <order className="js"></order>

// Create Order
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.user;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const {
      items,
      addressId,
      subtotal,
      deliveryCharge,
      tax,
      totalAmount,
      paymentMethod,
    } = req.body;

    // Required fields
    if (
      !items ||
      items.length === 0 ||
      !addressId ||
      subtotal === undefined ||
      deliveryCharge === undefined ||
      tax === undefined ||
      totalAmount === undefined ||
      !paymentMethod
    ) {
      return res.status(400).json({
        success: false,
        message: "Required order information is missing",
      });
    }

    // Validate payment method
    if (!["COD", "ONLINE_ON_DELIVERY"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // Get user's address
    const address = await Address.findOne({
      _id: addressId,
      userId,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Delivery address not found",
      });
    }

    // Create Order
    const order = await Order.create({
      userId,

      items,

      shippingAddress: {
        fullName: address.fullName,
        phone: address.phone,
        addressLine: address.addressLine,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        landmark: address.landmark,
        addressType: address.addressType,
      },

      subtotal: Number(subtotal),
      deliveryCharge: Number(deliveryCharge),
      tax: Number(tax),
      totalAmount: Number(totalAmount),

      paymentMethod,

      paymentStatus: "Pending",

      orderStatus: "Pending",
    });

    // Create Payment
    const payment = await Payment.create({
      userId,
      orderId: order._id,
      paymentMethod,
      paymentStatus: "Pending",
      transactionId: "",
      amount: Number(totalAmount),
      paidAt: null,
    });

    // Send response immediately
    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: {
        order,
        payment,
      },
    });

    // Background tasks

    const runBackgroundTasks = async () => {
      // Admin notification
      try {
        await createAdminNotification({
          type: ADMIN_NOTIFICATION_TYPES.NEW_ORDER,
          title: "New order received",
          message: `New order ${order.orderId} has been placed by ${user.name}.`,
          orderId: order._id,
          userId: user._id,
          metadata: {
            orderNumber: order.orderId,
            totalAmount: order.totalAmount,
            paymentMethod: order.paymentMethod,
          },
        });

        console.log(
          `✅ Admin notification created for new order ${order.orderId}`,
        );
      } catch (notificationError) {
        console.error(
          "⚠️ Admin notification failed:",
          notificationError.message,
        );
      }

      // Order email with HTML PDF invoice
      try {
        const populatedOrder = await Order.findById(order._id).populate({
          path: "items.productId",
          select: "productName images price discountPrice",
        });

        if (!populatedOrder) {
          throw new Error("Order not found while generating invoice");
        }

        // Existing order confirmation email HTML
        const html = orderPlacedEmail({
          name: user.name,
          orderId: populatedOrder.orderId,
          items: populatedOrder.items,
          subtotal: populatedOrder.subtotal,
          deliveryCharge: populatedOrder.deliveryCharge,
          tax: populatedOrder.tax,
          totalAmount: populatedOrder.totalAmount,
          paymentMethod: populatedOrder.paymentMethod,
          shippingAddress: populatedOrder.shippingAddress,
        });

        // Generate PDF from invoice HTML template
        let attachments = [];

        try {
          const invoicePdf = await generateInvoicePdf(
            populatedOrder,
            user.name,
          );

          attachments = [
            {
              filename: `MineKart-Invoice-${populatedOrder.orderId}.pdf`,
              content: invoicePdf,
              contentType: "application/pdf",
            },
          ];

          console.log("✅ Invoice PDF generated");
        } catch (pdfError) {
          console.error("⚠️ Invoice PDF generation failed:", pdfError.message);
        }

        // Send the email even if PDF generation fails
        await sendEmail({
          to: user.email,
          subject: `Order Placed - ${populatedOrder.orderId} 🛍️`,
          html,
          attachments,
        });

        console.log("✅ Order confirmation email sent");
      } catch (emailError) {
        console.error(
          "⚠️ Order confirmation email failed:",
          emailError.message,
        );
      }
    };

    // Keeps the Vercel function alive until background work finishes
    waitUntil(runBackgroundTasks());
  } catch (error) {
    console.log("Create Order Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
});

// Get My Orders
router.get("/", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.user;

    const orders = await Order.find({ userId })
      .populate({
        path: "items.productId",
        select: "productName images price discountPrice",
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: orders,
    });
  } catch (error) {
    console.log("Get Orders Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
});

// Get Customer Purchase History for AI Recommendations
router.get("/purchase-history", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.user;

    // Only successfully delivered orders.
    // Exclude orders with an active or completed return process.
    const orders = await Order.find({
      userId,
      orderStatus: "Delivered",
      returnStatus: {
        $nin: [
          "Requested",
          "Approved",
          "Pickup Scheduled",
          "Item Received",
          "Refund Processing",
          "Refunded",
        ],
      },
    })
      .populate({
        path: "items.productId",
        select:
          "productName images price discountPrice category subCategory brand rating stock",
        populate: [
          { path: "category", select: "categoryName" },
          { path: "subCategory", select: "subCategoryName" },
          { path: "brand", select: "brandName brandLogo" },
        ],
      })
      .sort({ createdAt: -1 });

    const purchaseMap = new Map();

    for (const order of orders) {
      for (const item of order.items) {
        const product = item.productId;

        // Skip products that no longer exist
        if (!product) continue;

        const productId = product._id.toString();

        if (!purchaseMap.has(productId)) {
          purchaseMap.set(productId, {
            product: product.toObject(),
            totalQuantity: 0,
            totalSpent: 0,
            totalOrders: 0,
            lastPurchasedAt: order.createdAt,
            orderIds: new Set(),
          });
        }

        const purchase = purchaseMap.get(productId);

        purchase.totalQuantity += Number(item.quantity || 0);
        purchase.totalSpent +=
          Number(item.discountPrice || 0) * Number(item.quantity || 0);

        purchase.orderIds.add(order._id.toString());

        if (order.createdAt > purchase.lastPurchasedAt) {
          purchase.lastPurchasedAt = order.createdAt;
        }
      }
    }

    const purchaseHistory = Array.from(purchaseMap.values())
      .map((purchase) => ({
        product: purchase.product,
        totalQuantity: purchase.totalQuantity,
        totalSpent: purchase.totalSpent,
        totalOrders: purchase.orderIds.size,
        lastPurchasedAt: purchase.lastPurchasedAt,
      }))
      .sort(
        (a, b) => new Date(b.lastPurchasedAt) - new Date(a.lastPurchasedAt),
      );

    return res.status(200).json({
      success: true,
      message: "Purchase history fetched successfully",
      count: purchaseHistory.length,
      data: purchaseHistory,
    });
  } catch (error) {
    console.error("Get Purchase History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch purchase history",
    });
  }
});

// ! PUBLIC TRACK ORDER => Login vagar order track
router.get("/track/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findOne({
      orderId: id.trim(),
    }).select(
      "orderId items shippingAddress subtotal deliveryCharge tax totalAmount paymentMethod paymentStatus orderStatus cancellationReason cancelledAt cancelledBy createdAt updatedAt",
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: order,
    });
  } catch (error) {
    console.log("Track Order Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ! orders path => view detail => UI OrderDetails
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params;

    const order = await Order.findOne({
      orderId: id,
      userId,
    }).populate({
      path: "items.productId",
      select: "productName images price discountPrice",
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: order,
    });
  } catch (error) {
    console.log("Get Order Details Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
});

// ! users ne order delete mate
router.put("/:id/cancel", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params;
    const { cancellationReason = "" } = req.body;

    const order = await Order.findOne({
      _id: id,
      userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // User can cancel only before shipping
    const cancellableStatuses = ["Pending", "Confirmed", "Processing"];

    if (!cancellableStatuses.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "This order can no longer be cancelled",
      });
    }

    // Prevent duplicate cancellation
    const previousStatus = order.orderStatus;

    order.orderStatus = "Cancelled";
    order.cancellationReason = cancellationReason.trim();
    order.cancelledAt = new Date();
    order.cancelledBy = "User";

    await order.save();

    // ! Send cancellation email
    if (previousStatus !== "Cancelled") {
      try {
        const user = await User.findById(userId).select("name email");

        const populatedOrder = await Order.findById(order._id).populate({
          path: "items.productId",
          select: "productName images price discountPrice",
        });

        if (user?.email && populatedOrder) {
          const emailItems = populatedOrder.items.map((item) => ({
            productName: item.productId?.productName || "Product",
            quantity: item.quantity || 0,
            totalPrice:
              Number(item.productId?.discountPrice || 0) *
              Number(item.quantity || 0),
          }));

          const html = orderCancelledEmail({
            name: user.name,
            orderId: populatedOrder.orderId,
            items: emailItems,
            subtotal: populatedOrder.subtotal,
            deliveryCharge: populatedOrder.deliveryCharge,
            tax: populatedOrder.tax,
            totalAmount: populatedOrder.totalAmount,
            paymentMethod: populatedOrder.paymentMethod,
            shippingAddress: populatedOrder.shippingAddress,
            cancellationReason: populatedOrder.cancellationReason,
            cancelledBy: "User",
          });

          await sendEmail({
            to: user.email,
            subject: `Order Cancelled - ${populatedOrder.orderId} ❌`,
            html,
          });

          console.log("✅ User cancellation email sent");
        }
      } catch (emailError) {
        console.error("⚠️ User cancellation email failed:", emailError.message);
      }
    }

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    console.log("Cancel Order Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
});

// ! RETURN ORDER => Customer Return Request
router.put("/:id/return", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params;
    const returnReason = String(req.body.returnReason || "").trim();

    const order = await Order.findOne({
      _id: id,
      userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Only delivered orders can be returned
    if (order.orderStatus !== "Delivered") {
      return res.status(400).json({
        success: false,
        message: "Only delivered orders can be returned",
      });
    }

    // Validate return reason
    if (!returnReason) {
      return res.status(400).json({
        success: false,
        message: "Return reason is required",
      });
    }

    if (returnReason.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Return reason cannot exceed 1000 characters",
      });
    }

    // Prevent duplicate return requests
    if (order.returnStatus && order.returnStatus !== "Not Requested") {
      return res.status(400).json({
        success: false,
        message: "A return request has already been submitted",
      });
    }

    // Support older orders that may already be marked Returned
    if (order.orderStatus === "Returned") {
      return res.status(400).json({
        success: false,
        message: "This order has already been returned",
      });
    }

    // Save request without completing the return
    order.returnReason = returnReason;
    order.returnRequestedAt = new Date();
    order.returnStatus = "Requested";
    order.returnReviewedAt = null;
    order.returnReviewedBy = null;
    order.returnRejectionReason = "";
    order.refundAmount = 0;
    order.refundId = "";
    order.refundedAt = null;

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Return request submitted successfully. Awaiting admin review.",
      data: order,
    });
  } catch (error) {
    console.error("Return Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

module.exports = router;
