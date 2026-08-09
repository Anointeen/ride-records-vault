# AutoCare Hub

Below is a concise, professional Lovable prompt optimized for building the AutoCare MVP as a responsive web app that can later be converted into a mobile app.

Build AutoCare — Responsive Vehicle Management & Maintenance Platform

Build a modern, production-ready MVP called AutoCare, a vehicle management and maintenance platform for car owners. The application should be designed mobile-first, fully responsive across mobile, tablet, and desktop, and structured so it can later be converted into a native mobile app or PWA.

Product Goal

AutoCare helps vehicle owners manage their cars by tracking vehicle information, maintenance schedules, service history, fuel usage, expenses, and service bookings with trusted mechanics and auto workshops.

Tagline: "Your car's health, maintenance, and service history — all in one place."

Design & UX Requirements

Use a clean, modern, premium automotive-tech aesthetic.

Mobile-first responsive design.

Optimize all layouts for future mobile app conversion.

On mobile screens, use a fixed bottom navigation bar with:
Home | My Car | Services | Records | Profile

On desktop/tablet, adapt navigation appropriately using a sidebar or top navigation.

Use reusable components and a consistent design system.

Include responsive cards, forms, modals, alerts, badges, charts, and empty states.

Use clear vehicle health indicators:

Green = Good

Yellow = Attention Needed

Red = Service Overdue

Ensure accessible typography, spacing, contrast, and touch-friendly controls.

Include loading, error, success, and empty states.

Use realistic sample data rather than placeholder lorem ipsum.

Avoid unnecessary animations that could affect performance.

Core User Flow

Sign Up → Add Vehicle → Enter Mileage → View Dashboard → Track Maintenance → Receive Reminder → Find Service Provider → Book Service → Record Service History

Required Screens

1. Authentication & Onboarding

Create:

Splash screen

Welcome screen

Sign up

Login

Forgot password

OTP/email verification

Add first vehicle

Setup completion screen

Vehicle Setup Fields

Make

Model

Year

Trim/variant

Transmission

Fuel type

Current mileage

License plate

VIN (optional)

Vehicle photo (optional)

2. Home Dashboard

Create a personalized dashboard showing:

User greeting

Vehicle selector for users with multiple vehicles

Vehicle health score (e.g., 82/100)

Overall status: Good / Attention Needed / Service Overdue

Current mileage

Next maintenance due

Maintenance countdown by date or mileage

Upcoming maintenance list

Recent activity

Quick actions:

Book Service

Log Fuel

Add Service

Add Expense

The dashboard should immediately answer:

"How is my car doing, and what do I need to do next?"

3. My Car

Create:

My Vehicles

List all vehicles

Add vehicle

Switch active vehicle

Vehicle Profile

Display:

Vehicle photo

Make/model/year

VIN

License plate

Mileage

Fuel type

Transmission

Sections:

Vehicle Health

Maintenance

Service History

Fuel

Expenses

Documents

Vehicle Health

Show an estimated health score with categories:

Engine

Transmission

Brakes

Tyres

Battery

Suspension

Cooling System

Clearly state that health scores are estimates based on recorded maintenance data and are not professional diagnostic results.

Mileage

Update mileage

Mileage history

Mileage trends

Documents

Allow users to upload and track:

Vehicle registration

Insurance

Inspection certificates

Warranty

Purchase documents

Service documents

Include document expiry reminders.

4. Maintenance

Create:

Maintenance Overview

Sections:

Due Now

Due Soon

Upcoming

Completed

Maintenance Schedule

Display a chronological maintenance timeline based on vehicle mileage and time intervals.

Add Maintenance

Fields:

Maintenance type

Date

Mileage

Cost

Workshop

Notes

Receipt upload

Maintenance Detail

Show complete service information with options to edit or delete.

Maintenance Reminder

Show:

Maintenance type

Vehicle

Due date/mileage

Book Service

Mark as Completed

Remind Me Later

5. Services

Create a service marketplace for:

Mechanics

Auto electricians

AC repair

Tyre services

Car detailing

Car wash

Towing

Service Provider Search

Allow filtering by:

Service type

Location

Vehicle

Price

Rating

Provider List

Each provider card should display:

Business name

Rating

Distance

Verified badge

Services offered

View Profile button

Provider Profile

Display:

Business information

Verification status

Photos

Location

Opening hours

Services

Price range

Reviews and ratings

Actions:

Book Service

Call

Message

Get Directions

Book Service

Create a simple booking flow:

Select service

Select vehicle

Select date

Select time

Confirm location

Confirm booking

Booking Confirmation

Show:

Workshop

Service

Vehicle

Date/time

Location

Estimated price

My Bookings

Tabs:

Upcoming

Completed

Cancelled

Booking Details

Show booking status with a progress tracker:

Booking Confirmed → Vehicle Received → Inspection → Service in Progress → Ready for Pickup → Completed

6. Records

Create a centralized records section with:

Service History

Chronological timeline of all vehicle services.

Fuel Tracking

Allow users to record:

Date

Mileage

Litres

Price per litre

Total cost

Fuel station

Fuel type

Receipt

Display:

Fuel spending

Average fuel consumption

Cost per kilometre

Fuel efficiency

Monthly trends

Expense Tracking

Categories:

Maintenance

Fuel

Repairs

Insurance

Registration

Car wash

Tolls

Parking

Other

Display:

Total vehicle cost

Monthly expenses

Annual expenses

Expense breakdown charts

Digital Vehicle Report

Generate a summary of:

Vehicle age

Mileage

Maintenance history

Major repairs

Current maintenance status

Upcoming maintenance

7. Profile

Create:

User profile

Personal information

Notification preferences

Language

Currency

Location

Privacy

Security

Subscription

Help & Support

FAQs

Contact support

Report a problem

Terms of Service

Privacy Policy

8. Notifications

Create a notification center for:

Maintenance reminders

Service bookings

Booking status updates

Document expiry

Insurance renewal

Vehicle inspection reminders

Important account notifications

Backend & Data Structure

Use a scalable architecture with authentication and persistent data storage.

Create database entities for:

Users

Vehicles

Vehicle Makes

Vehicle Models

Maintenance Schedules

Maintenance Records

Service Providers

Services

Bookings

Payments

Reviews

Fuel Records

Expense Records

Documents

Notifications

Subscriptions

Support Tickets

Implement proper relationships between users, vehicles, maintenance records, service providers, and bookings.

Use secure authentication and authorization. Users should only be able to access their own private vehicle and financial records.

MVP Scope

Prioritize these features for the first version:

Authentication

Vehicle management

Vehicle dashboard

Mileage tracking

Maintenance schedules

Maintenance reminders

Service history

Fuel tracking

Expense tracking

Service provider discovery

Service provider profiles

Service booking

Booking management

Notifications

User profile and settings

Do not build a complex spare-parts marketplace, insurance integration, or advanced AI diagnostic system in the initial MVP. Structure the architecture so these features can be added later.

Important Technical Requirements

Build with a scalable, modular architecture.

Use reusable components throughout the application.

Make the application fully responsive.

Prioritize mobile layouts because the web app will later be converted into a mobile app.

Use a fixed bottom navigation on mobile.

Ensure all buttons and interactive elements are touch-friendly.

Make forms easy to complete on small screens.

Use realistic sample data to demonstrate the full user experience.

Implement proper validation and error handling.

Ensure the app is visually polished and feels like a real commercial product, not a prototype.

Prepare the codebase for future PWA/native mobile conversion.

Keep the MVP focused, fast, and easy to use.

The final result should feel like a professional automotive technology startup product with a clean, trustworthy, premium user experience.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ride-records-vault.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d3747606-9164-47e9-8a7a-c590bb45d3bc).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
