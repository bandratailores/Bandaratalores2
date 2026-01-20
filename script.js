// ================= CONFIG =================
const CONFIG = {
    LOCAL_STORAGE: {
        MEASUREMENTS_KEY: 'bandra_sri_lanka_measurements',
        APPOINTMENTS_KEY: 'bandra_sri_lanka_appointments',
        AUTO_SAVE_PREFIX: 'bandra_sri_lanka_autosave_'
    },
    VALIDATION: {
        NAME: { min: 2, max: 50, pattern: /^[a-zA-Z\s]+$/ },
        EMAIL: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
        PHONE: {
            sriLankaPattern: /^(?:\+94|0)?[1-9]\d{8}$/,
            formatPattern: /^(?:\+94|0)([1-9]\d{8})$/
        }
    },
    WHATSAPP: {
        BUSINESS_NUMBER: '9476967757',
        CUSTOMER_MESSAGE:
            'Hello Bandra Tailores, I would like to inquire about saree blouse tailoring services in Sri Lanka.'
    },
    LOCATION: {
        COUNTRY: 'Sri Lanka',
        SERVICE_AREAS: ['Colombo', 'Dehiwala', 'Mount Lavinia', 'Rajagiriya', 'Nugegoda'],
        TIMEZONE: 'Asia/Colombo'
    }
};

// ================= UTILITIES =================
const Utils = {
    generateId: () => 'id_' + Math.random().toString(36).slice(2),
    debounce(fn, delay) {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), delay);
        };
    },
    throttle(fn, limit) {
        let lock;
        return (...args) => {
            if (!lock) {
                fn(...args);
                lock = true;
                setTimeout(() => (lock = false), limit);
            }
        };
    },
    validateName: name =>
        CONFIG.VALIDATION.NAME.pattern.test(name) &&
        name.length >= 2 &&
        name.length <= 50,
    validateEmail: email => CONFIG.VALIDATION.EMAIL.pattern.test(email),
    sanitizeInput: v => v.replace(/[<>]/g, '').trim(),
    showError(el, msg) {
        el.textContent = msg;
        el.className = 'form-error';
    },
    showSuccess(el, msg) {
        el.textContent = msg;
        el.className = 'form-success';
    },
    clearMessage(el) {
        el.textContent = '';
        el.className = '';
    }
};

// ================= VALIDATOR =================
class SriLankaValidator {
    static validatePhone(phone) {
        return CONFIG.VALIDATION.PHONE.sriLankaPattern.test(phone.replace(/\s/g, ''));
    }

    static formatPhone(phone) {
        const match = phone.replace(/\s/g, '').match(CONFIG.VALIDATION.PHONE.formatPattern);
        return match ? '94' + match[1] : null;
    }

    static validateDate(date) {
        const selected = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const max = new Date();
        max.setDate(max.getDate() + 90);
        return selected >= today && selected <= max;
    }
}

// ================= WHATSAPP =================
class SriLankaWhatsApp {
    constructor() {
        this.number = CONFIG.WHATSAPP.BUSINESS_NUMBER;
    }

    sendBusinessMessage(text) {
        const url = `https://wa.me/${this.number}?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank', 'noopener');
    }

    sendCustomerMessage(phone, text) {
        const formatted = SriLankaValidator.formatPhone(phone);
        if (!formatted) return;
        const url = `https://wa.me/${formatted}?text=${encodeURIComponent(text)}`;
        setTimeout(() => window.open(url, '_blank', 'noopener'), 3000);
    }
}

// ================= STORAGE =================
class SriLankaStorage {
    load(key) {
        return JSON.parse(localStorage.getItem(key) || '[]');
    }

    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    add(key, payload) {
        const data = this.load(key);
        data.push({
            id: Utils.generateId(),
            timestamp: new Date().toISOString(),
            ...payload
        });
        this.save(key, data);
        return payload;
    }
}

// ================= FORM VALIDATOR =================
class FormValidator {
    constructor(form) {
        this.form = form;
        this.errors = new Map();
    }

    validateField(field) {
        const v = field.value.trim();
        let ok = true;
        let msg = '';

        if (!v) {
            ok = false;
            msg = 'This field is required';
        } else if (field.name === 'Name' && !Utils.validateName(v)) {
            ok = false;
            msg = 'Invalid name';
        } else if (field.name === 'Email' && !Utils.validateEmail(v)) {
            ok = false;
            msg = 'Invalid email';
        } else if (field.name === 'Contact Number' && !SriLankaValidator.validatePhone(v)) {
            ok = false;
            msg = 'Invalid Sri Lankan phone number';
        }

        this.errors.set(field.name, { ok, msg });
        field.classList.toggle('invalid', !ok);
        return ok;
    }

    validateAll() {
        let valid = true;
        [...this.form.elements].forEach(el => {
            if (el.name && !this.validateField(el)) valid = false;
        });
        return valid;
    }
}

// ================= FORM SUBMISSION =================
class SriLankaForm {
    constructor(formId, type) {
        this.form = document.getElementById(formId);
        this.type = type;
        this.validator = new FormValidator(this.form);
        this.storage = new SriLankaStorage();
        this.whatsapp = new SriLankaWhatsApp();
        this.status = this.form.querySelector('.form-status');
        this.init();
    }

    init() {
        this.form.addEventListener('submit', e => this.submit(e));
    }

    submit(e) {
        e.preventDefault();
        Utils.clearMessage(this.status);

        if (!this.validator.validateAll()) {
            Utils.showError(this.status, 'Please fix the errors above.');
            return;
        }

        const data = {};
        new FormData(this.form).forEach((v, k) => (data[k] = Utils.sanitizeInput(v)));

        const key =
            this.type === 'measurement'
                ? CONFIG.LOCAL_STORAGE.MEASUREMENTS_KEY
                : CONFIG.LOCAL_STORAGE.APPOINTMENTS_KEY;

        this.storage.add(key, data);

        this.whatsapp.sendBusinessMessage(
            `New ${this.type.toUpperCase()} from Sri Lanka\nName: ${data.Name}\nPhone: ${data['Contact Number']}`
        );

        this.whatsapp.sendCustomerMessage(
            data['Contact Number'],
            `Ayubowan ${data.Name},\n\nThank you for contacting Bandra Tailores Sri Lanka. We will contact you shortly.`
        );

        Utils.showSuccess(this.status, 'Submitted successfully!');
        this.form.reset();
    }
}

// ================= INIT =================
document.addEventListener('DOMContentLoaded', () => {
    new SriLankaForm('measurementForm', 'measurement');
    new SriLankaForm('appointmentForm', 'appointment');
});
