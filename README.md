FormPay

Create. Collect. Get Paid.

FormPay is a payment-enabled form and registration SaaS platform designed to simplify how businesses, event organisers, educators, and digital entrepreneurs collect information, manage registrations, and receive payments.

Instead of relying on separate tools for registration forms and payment collection, FormPay brings these processes together in one platform.

Project Overview

FormPay enables organisers to create customised registration forms, collect participant information, configure free or paid registrations, and manage submissions through an organiser dashboard.

The platform is designed for:

Event organisers and conference hosts.

Webinar and workshop organisers.

Online academies and educators.

Digital product creators.

Independent entrepreneurs and service providers.

The Problem

Many businesses and independent organisers use disconnected platforms to manage registrations and collect payments. This often creates unnecessary complexity, manual payment verification, fragmented records, and a less convenient registration experience.

Our Solution

FormPay aims to simplify this process by combining form creation, registration management, and payment processing into one workflow.

Core Features

User Authentication: Organiser registration and login.

Organiser Dashboard: Centralised management of forms and submissions.

Custom Form Builder: Create forms with configurable fields.

Public Registration Forms: Publish forms and share registration links.

Free Registration: Collect participant information without payment.

Paid Registration: Configure registration fees and initiate Stripe Checkout.

Submission Management: Retrieve and manage participant submissions.

Payment Verification: Receive Stripe webhook events and update payment statuses.

Technology Stack

Frontend

HTML5

CSS3

JavaScript

Backend

Node.js

Express.js

Database

MongoDB

Mongoose

Validation

Joi

Payment Infrastructure

Stripe Checkout Sessions API

Stripe Webhooks

Development Tools

Git

GitHub

Visual Studio Code

Payment Infrastructure

FormPay integrates Stripe Checkout to initiate payments for paid registrations.

The current implementation includes:

Stripe Checkout Sessions API integration.

Server-side checkout session creation.

Stripe webhook endpoint.

Payment status tracking in MongoDB.

Stripe test-mode payment integration.

Planned payment integrations include Stripe Connect for eligible connected-account use cases and Paystack for additional payment collection options, particularly for eligible Nigerian businesses.

Provider availability, connected-account eligibility, payment methods, and settlement capabilities must be verified before production use. Live payment processing and automated organiser payouts are not currently claimed as completed features.

How FormPay Works

An organiser creates an account.

The organiser creates a registration form.

Custom fields and registration details are configured.

The form is published and its public link is shared.

A participant completes the registration form.

For free forms, the submission is saved directly.

For paid forms, the backend creates a Stripe Checkout Session.

The participant is redirected to Stripe Checkout.

Stripe sends a webhook event to FormPay.

FormPay updates the submission's payment status after successful payment verification.

Project Architecture

The frontend communicates with the Express.js backend through REST API endpoints. MongoDB stores application data, while Stripe provides the hosted checkout experience and webhook events for payment verification.

The project is organised into three main directories:

client/ – Frontend application.

server/ – Backend application, API routes, models, middleware, and configuration.

docs/ – Project documentation and design references.

Development Status

Current Stage: MVP Development and Integration Testing

Implemented:

User authentication.

Organiser form management.

Dynamic form creation.

Public registration forms.

Free registration submissions.

MongoDB persistence.

Stripe Checkout Session integration.

Stripe webhook handling.

In progress and planned:

Complete end-to-end Stripe payment verification testing.

Paystack integration.

Stripe Connect integration, subject to eligibility.

Advanced transaction management.

Organiser analytics.

Platform commission management.

Production deployment and payment readiness.

Product Roadmap

Phase 1: Core form creation and registration. Phase 2: Payment processing and verification.

Phase 3: Multiple payment providers.

Phase 4: Transaction analytics and reporting.

Phase 5: Subscription plans and monetisation.

Phase 6: Advanced organiser tools and integrations.

Security

Security is an important part of FormPay's development.

Current security considerations include:

Environment-based configuration for sensitive credentials.

Password-based user authentication.

HTTP-only authentication cookies.

JWT-based session verification.

Organiser ownership checks for protected form operations.

Server-side payment session creation.

Stripe webhook signature verification.

Server-side payment status updates.

API keys, passwords, database credentials, and other sensitive configuration values must never be committed to this repository.

Contributing

FormPay is currently being developed as a buildathon project. Feedback, suggestions, and contributions that improve the platform's functionality, usability, security, and scalability are welcome.

Disclaimer

FormPay is an evolving software project developed as part of a buildathon. Some features and integrations remain under development or testing. The presence of a planned integration in this README does not imply that it is already available for production use.

FormPay

Create. Collect. Get Paid.

Simplifying registration and payment collection for the digital economy.
