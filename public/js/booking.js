document.addEventListener("DOMContentLoaded", () => {
  const bookNowBtn = document.getElementById("book-now-btn");
  if (!bookNowBtn) return;

  const checkInInput = document.getElementById("checkIn");
  const checkOutInput = document.getElementById("checkOut");
  const pricePreview = document.getElementById("price-preview");
  const listingId = bookNowBtn.dataset.listingId;
  const pricePerNight = parseInt(bookNowBtn.dataset.price);

  // Set min date to today
  const today = new Date().toISOString().split("T")[0];
  checkInInput.setAttribute("min", today);
  checkOutInput.setAttribute("min", today);

  // Update checkout min when checkin changes
  checkInInput.addEventListener("change", () => {
    checkOutInput.setAttribute("min", checkInInput.value);
    if (checkOutInput.value && checkOutInput.value <= checkInInput.value) {
      checkOutInput.value = "";
    }
    updatePricePreview();
  });

  checkOutInput.addEventListener("change", updatePricePreview);

  function updatePricePreview() {
    if (checkInInput.value && checkOutInput.value) {
      const days = Math.ceil(
        (new Date(checkOutInput.value) - new Date(checkInInput.value)) /
          (1000 * 60 * 60 * 24)
      );
      if (days > 0) {
        const total = days * pricePerNight;
        pricePreview.innerHTML = `<strong>${days} night(s)</strong> × ₹${pricePerNight.toLocaleString("en-IN")} = <strong>₹${total.toLocaleString("en-IN")}</strong>`;
        pricePreview.style.display = "block";
      } else {
        pricePreview.style.display = "none";
      }
    } else {
      pricePreview.style.display = "none";
    }
  }

  bookNowBtn.addEventListener("click", async () => {
    const checkIn = checkInInput.value;
    const checkOut = checkOutInput.value;

    // Client-side validation
    if (!checkIn || !checkOut) {
      alert("Please select both check-in and check-out dates.");
      return;
    }
    if (new Date(checkOut) <= new Date(checkIn)) {
      alert("Check-out date must be after check-in date.");
      return;
    }

    // Show loading
    bookNowBtn.disabled = true;
    bookNowBtn.innerHTML =
      '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';

    try {
      // Step 1: Create order
      const response = await fetch(`/create-order/${listingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkIn, checkOut }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.message || "Failed to create order.");
        resetButton();
        return;
      }

      // Step 2: Open Razorpay checkout
      const options = {
        key: data.key_id,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "Wanderlust",
        description: `Booking: ${data.listing.title}`,
        order_id: data.order.id,
        handler: async function (response) {
          // Step 3: Verify payment
          bookNowBtn.innerHTML =
            '<span class="spinner-border spinner-border-sm me-2"></span>Verifying Payment...';

          try {
            // Submit via form POST for redirect
            const form = document.createElement("form");
            form.method = "POST";
            form.action = "/verify-payment";

            const fields = {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              listingId: data.listing._id,
              checkIn: data.checkIn,
              checkOut: data.checkOut,
              totalPrice: data.totalPrice,
            };

            for (const [key, value] of Object.entries(fields)) {
              const input = document.createElement("input");
              input.type = "hidden";
              input.name = key;
              input.value = value;
              form.appendChild(input);
            }

            document.body.appendChild(form);
            form.submit();
          } catch (err) {
            alert("Payment verification failed. Please contact support.");
            resetButton();
          }
        },
        modal: {
          ondismiss: function () {
            resetButton();
          },
        },
        theme: {
          color: "#fe424d",
        },
      };

      const rzp = new Razorpay(options);

      rzp.on("payment.failed", function (response) {
        alert("Payment failed: " + response.error.description);
        resetButton();
      });

      rzp.open();
    } catch (err) {
      console.error(err);
      alert("Something went wrong. Please try again.");
      resetButton();
    }
  });

  function resetButton() {
    bookNowBtn.disabled = false;
    bookNowBtn.innerHTML = '<i class="fa-solid fa-credit-card me-2"></i>Book Now';
  }
});