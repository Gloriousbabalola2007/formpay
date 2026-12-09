# FormPay

**Payment-enabled forms and registration SaaS platform.**

FormPay is a SaaS platform designed to help digital businesses, independent organisers and service providers create customised registration forms, collect customer information and payments, and manage registrations from one dashboard.

## Project Vision

To simplify how businesses collect payments and manage registrations without having to develop their own payment-enabled registration systems.

## Core Product Components

1. Public landing page
2. User authentication
3. Organiser dashboard
4. Custom form builder
5. Payment collection and integration
6. Submission and transaction management

## Technology Stack

- Frontend: HTML, CSS and JavaScript
- Backend: Node.js and Express.js
- Database: MongoDB
- ODM: Mongoose
- Validation: Joi
- Payment integrations: Stripe Connect and Paystack

## Payment Strategy

Stripe Connect is the primary planned payment integration. Paystack is being considered as an additional provider for eligible Nigerian businesses and use cases.

Provider availability, connected-account eligibility and settlement capabilities must be verified before production use.

## Development Status

Project preparation and initial interface planning.

## Repository Structure

- `client/` – Frontend application
- `server/` – Backend application
- `docs/` – Project documentation and design references

## Security

API keys, passwords, database credentials and other sensitive configuration values must never be committed to this repository.

## Project Documentation

See the `docs/` directory for wireframes, architecture and project planning.

## Disclaimer

This project is being developed as part of a buildathon. Features and integrations will be tested and their implementation status documented accurately.