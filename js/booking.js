/* Day 9 — Table booking form and client-side validation */
(() => {
    const PHONE_MIN = 10;
    const PHONE_MAX = 15;
    const GUEST_MIN = 1;
    const GUEST_MAX = 12;

    const bookingForm = document.getElementById("booking-form");
    const bookingConfirmation = document.getElementById("booking-confirmation");
    const bookingFeedback = document.getElementById("booking-feedback");
    const bookingNote = document.getElementById("booking-note");

    // Cache each field and its error element once, in keyboard/source order.
    const bookingFields = ["name", "phone", "date", "guests"].map(name => ({
        name,
        input: document.getElementById("booking-" + name),
        error: document.getElementById(name + "-error")
    }));
    const inputs = Object.fromEntries(bookingFields.map(field => [field.name, field.input]));
    const summary = Object.fromEntries(
        ["name", "phone", "date", "guests", "note", "note-row"].map(name =>
            [name, document.getElementById("summary-" + name)])
    );

    // Use local calendar dates rather than UTC, so "today" matches the visitor.
    function localDateString(date = new Date()) {
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return date.getFullYear() + "-" + month + "-" + day;
    }

    function validateName(value) {
        return value ? "" : "Please enter your name.";
    }

    function validatePhone(value) {
        if (!value) return "Please enter your phone number.";
        const digits = value.replace(/\D/g, "");
        const allowed = /^\+?[\d\s()\-]+$/.test(value);
        // Permit common formatting but reject letters, repeated digits and implausible lengths.
        if (!allowed || digits.length < PHONE_MIN || digits.length > PHONE_MAX ||
            /^(\d)\1+$/.test(digits)) {
            return "Please enter a valid phone number with 10–15 digits.";
        }
        return "";
    }

    function validateDate(value, today) {
        if (!value) return "Please choose a booking date.";
        const parsed = new Date(value + "T00:00:00");
        // Date may roll an invalid date into the next month; round-trip to detect that.
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
            Number.isNaN(parsed.getTime()) || localDateString(parsed) !== value) {
            return "Please choose a valid calendar date.";
        }
        return value < today ? "Please choose today or a future date." : "";
    }

    function validateGuests(value) {
        if (!value) return "Please enter the number of guests.";
        const guests = Number(value);
        if (!Number.isInteger(guests) || guests < GUEST_MIN || guests > GUEST_MAX) {
            return "Please enter a whole number from 1 to 12.";
        }
        return "";
    }

    const validators = {
        name: validateName,
        phone: validatePhone,
        date: validateDate,
        guests: validateGuests
    };

    function validateField(field, today) {
        return validators[field.name](field.input.value.trim(), today);
    }

    // Keep error visibility and screen-reader state synchronized.
    function showFieldError(field, message) {
        field.error.textContent = message;
        field.error.hidden = !message;
        if (message) {
            field.input.setAttribute("aria-invalid", "true");
        } else {
            field.input.removeAttribute("aria-invalid");
        }
    }

    function clearConfirmation() {
        bookingConfirmation.hidden = true;
        bookingFeedback.textContent = "";
    }

    function validateRequiredFields(today) {
        inputs.date.min = today;
        let firstInvalid = null;
        bookingFields.forEach(field => {
            const message = validateField(field, today);
            showFieldError(field, message);
            if (message && !firstInvalid) firstInvalid = field.input;
        });
        return firstInvalid;
    }

    function renderConfirmation() {
        // textContent displays user input as text instead of interpreting it as HTML.
        summary.name.textContent = inputs.name.value.trim();
        summary.phone.textContent = inputs.phone.value.trim();
        const date = new Date(inputs.date.value + "T00:00:00");
        summary.date.textContent = date.toLocaleDateString("en-GB", {
            day: "numeric", month: "long", year: "numeric"
        });
        const guests = Number(inputs.guests.value);
        summary.guests.textContent = guests + (guests === 1 ? " guest" : " guests");
        const note = bookingNote.value.trim();
        summary.note.textContent = note;
        summary["note-row"].hidden = !note;
        bookingConfirmation.hidden = false;
        bookingFeedback.textContent = "Your demo booking details are valid.";
        bookingConfirmation.focus();
    }

    function handleSubmit(event) {
        // Practice only: never navigate, send a request, or store visitor details.
        event.preventDefault();
        clearConfirmation();
        const firstInvalid = validateRequiredFields(localDateString());
        if (firstInvalid) {
            bookingFeedback.textContent = "Please check the highlighted fields and try again.";
            firstInvalid.focus();
            return;
        }
        renderConfirmation();
    }

    // Refresh existing errors during edits, but wait for submit to show new errors.
    bookingFields.forEach(field => {
        field.input.addEventListener("input", () => {
            clearConfirmation();
            if (field.input.getAttribute("aria-invalid") === "true") {
                showFieldError(field, validateField(field, localDateString()));
            }
        });
    });
    bookingNote.addEventListener("input", clearConfirmation);
    bookingForm.addEventListener("submit", handleSubmit);

    inputs.date.min = localDateString();
    bookingForm.hidden = false;
})();
