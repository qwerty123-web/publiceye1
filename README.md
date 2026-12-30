# Public Eye

Prepaid auto-rickshaw booking inside Shivamogga: passengers get a fixed-fare e-ticket, scan the auto's QR to check the driver and start the ride, and Traffic Police see drivers, permits, rides and complaints in one place. Hackathon prototype for PS 6. All people, autos and complaints in it are invented samples. It is not an official police service.

## Start it

1. Install **Node.js LTS** from https://nodejs.org (22.13 or newer). Nothing else is needed.
2. Windows: double-click `START-WINDOWS.bat`. Mac or Linux: run `./start-mac-linux.sh`.
3. Open http://localhost:3000.
4. **Phones:** connect them to the same Wi-Fi and open the address shown in the black window. If a phone cannot open it, allow Node.js in the Windows firewall message. College Wi-Fi sometimes blocks this, so use a phone hotspot.
5. **Current location on phones:** open the **https** address shown in the black window (port 3443). Phones share their location only on a secure link. The first time, the phone warns about the certificate: tap Advanced, then Proceed. If the plain link is open, tapping "Use my current location" moves to the secure link by itself.

Demo accounts (password `demo123`): passenger 5555500001, driver 5555500002, officer 5555500003, admin 5555500004. The black bar at the top also changes role with one tap.

## Women’s safety

Passengers reach it from the booking screen, from every ride in progress and from My account. It has call buttons for 112 (police emergency), 181 (Women Helpline) and 1091 (women police helpline), sharing the ride with family, and an SOS. The SOS is an urgent complaint linked to the ride, the driver and the auto, with the location if the phone shares it. It goes to the officer of that stand, every other officer is told, and it is listed first on the police dashboard and complaints list. Confirm the helpline numbers with the Shivamogga police before real use.

## Book by phone call

A passenger opens **Book by phone call** (no account needed), types a mobile number and calls. Every signed-in officer's screen rings. The officer who answers gets the number filled in, asks for the pickup and the drop, and issues the e-ticket. It opens on the passenger's phone and can be sent on WhatsApp. No voice line is connected: in the demo the two people speak directly or over a normal phone call. For real use, connect a phone service to `callStart`.

## Stops and Share auto

- **Add stop.** After choosing the drop, the passenger can add up to two stops from the search or the map. The fixed fare, the map and the trip limit then count the whole road through them. The driver, the ticket and the police record show every stop.
- **Share auto.** Two passengers starting within 0.8 km of each other and going the same way share one auto. Each has an own ticket, OTP and a fixed fare that is 30% lower. Nobody rides more than 1.4 times their own road plus 0.5 km. If nobody is found in 2 minutes, the passenger chooses: keep looking, or an own auto at the full fare. If one cancels after matching, the other keeps the auto and the price. The co-passenger is shown by first name only. Sharing works inside the city and without stops.
- **The 30% is a sample value.** Admin, Fares, Share auto changes it or turns it off (0). It needs approval by the transport authority.
- **Demo.** One device: Demo next to Stops and Share auto on the sign-in page, or the button Add a sample co-passenger while waiting. Two phones: both book Share auto for the same way within 2 minutes, with different mobile numbers.

## Host on Render

One public https link that every phone shares, on any network. [render.yaml](render.yaml) holds the settings.

1. Sign in at https://dashboard.render.com with GitHub, choose **New**, then **Blueprint**, and pick this repository.
2. Render asks for **STAFF_CODE**. Type your own secret of 8 or more characters. Police and admin sign-in then needs it, also for the demo accounts, because their password is public. If it is missing, the server makes a random one and writes it in its log.
3. Press **Apply** and open the link when it says Live. Every push to `main` runs the tests and then deploys again.

**The free plan loses new data**: Render's free servers sleep after 15 minutes without visitors, and each sleep, restart or deploy puts the sample data back. Download a backup first (Admin, Backup) and restore it afterwards. To keep data for good, use a paid plan with a disk; the lines are in render.yaml. Use sample names and numbers on a public demo: no SMS service checks who owns a number, and the demo passenger and driver accounts are shared by everyone.

## Where data is kept

- **Server:** one SQLite database for everyone. This is the main one. A copy is made each day and the last 7 are kept.
- **Phone:** a passenger's or driver's own SQLite database (sql.js, saved in the browser's storage), with only that person's rides and details. The app opens from it without internet. Ratings, favourites, emergency contacts and complaints made without internet wait there and are sent once when it is back. Booking and ride actions need internet. Logging out deletes it. My account, Saved on this phone.
- **Riders register:** Police, Riders. Only officer and admin accounts can open it; the server refuses everyone else. Numbers are partly hidden in the list, and each opened record is written in the audit trail. Police data is never saved on a device by the app. A driver still sees the name of the passenger they carry, and the number during the ride.
- **Backup:** Admin, Backup. Download the whole database, or restore it. A restore checks the file, keeps a copy of the present data and signs everyone out.
- The GitHub Pages copy has no server: each browser keeps its own sample data there.

## Schedule an auto

A signed-in passenger books one verified driver by the hour (1 to 6), for a full day (8 hours), a week or a month, up to 60 days ahead, in day hours only. Week and month: 1 to 8 hours a day, every day, Monday to Saturday or Monday to Friday. The price is fixed first; only days that happen are charged. All free drivers with valid papers near the pickup are asked, or a saved driver first (others after 2 hours). Each day starts with the passenger's code. A driver cannot take work that clashes, and gets no normal rides from 30 minutes before. Both get a reminder an hour before. The passenger can skip a day up to 2 hours before or cancel the rest. If a driver drops out or is suspended, others are asked. Police: Scheduled autos. **Sample prices** (₹180 an hour; day 10%, week 15%, month 25% less; 10 km an hour): Admin, Fares. They need approval by the transport authority. The kilometre limit is shown but not measured, and reminders are inside the app only.

## Driver ranking

Verified drivers with at least 3 ratings in the last 30 days are ranked by passenger rating. Each driver starts with five 4-star ratings in the ranking, so a few perfect ratings do not beat many good ones; the stars shown are the real average. Drivers see the best ten by rating or by performance (the driver score), their own place, and how many 5-star rides bring them one place up. Passengers open **Top rated drivers**, and the top three carry a mark on the ride page and after a scan. Nobody is shown as the worst: a driver outside the best ten sees only his or her own place.

## Live location, meter check, scores and hotspots

- **Live location.** The driver turns it on under Rides now. The passenger of that ride, anyone with the shared link and the police see the auto move. The place is kept in memory only, never saved, and stops when the ride ends or the driver goes offline. Phones need the https address. A browser stops sending when the phone screen is locked. More than 30 km from Shivamogga nothing is sent; the demo then offers a sample location.
- **Meter check.** After a ride the passenger types the meter amount. More than ₹10 above the expected day fare makes one overcharging complaint, with the reading, expected amount, distance and optional photo.
- **Driver score (0 to 100).** Ratings, complaints, refused rides, police actions and the last inspection, over 90 days. Complaints closed without action and declined far pickups never count. Among autos at about the same distance, the better score is asked first. Police: Driver scorecard.
- **Hotspots.** Complaints by pickup place, weekday and time of day.
- **Refused rides.** Report, Auto refused my ride: scan or type the auto number. No booking needed.
- **Emergency contacts.** Up to two. On a night ride or an SOS, contacts who use the app get a notice; for others the phone opens WhatsApp or SMS with the message ready. The app cannot send SMS by itself.
- **Fare preview.** Admin, Fares: the effect on usual trips and on the last 30 days shows before saving.
- **QR stickers.** Police, QR stickers: all verified autos, six on an A4 sheet. Set `PUBLIC_URL` to the final address before printing.
- **Phone app.** Over a trusted https address the app can be installed and opens without internet; booking still needs a connection.

Before real use: connect an SMS service, a payment gateway and the Vahan/Sarathi registers, use a proper https certificate, and have the terms, the privacy notice, the fares and the score rules approved.

## Guided demos (one device)

On the sign-in page, pick **Passenger**, **Auto driver** or **Traffic Police**, then **Watch the demo**. The demo plays on the real screens: a caption says what is shown, the part is highlighted and the buttons are tapped for you. Pause or skip any time; at the end, start the next role. Passenger: about 1 min 40 s (book, fixed fare, scan the auto and see every driver detail, the ride, receipt, rating, favourites, complaint). Auto driver: about 1 min (request, accept, directions, payment, rating the passenger, QR, papers). Traffic Police: about 1 min 10 s (dashboard, urgent complaints, live transport, acting on a complaint, inspecting an authorised and an expired auto, approvals, history, search, reports). Works on the laptop server and on Netlify.

## Live demo on 3 phones

Open **Guide** in the black demo bar (or http://localhost:3000/#demo-guide on the laptop). It has a QR code to open the app on each phone, one-tap demo accounts (Passenger Ananya R 5555500001, Driver Manjunath K 5555500002, Police Officer Kavitha 5555500003, password demo123), the step-by-step story, a sticker of an auto with expired papers for the police to scan, and a button to start the demo fresh. In the demo, booking requests go to the demo driver first, so the driver phone always gets them. Use the https address on the phones so the camera can scan QR codes.

## 3-minute demo

1. **Passenger:** choose Kuvempu University first. The app refuses it: 27.7 km, and one auto trip can be up to 10 km. Then choose JNN College of Engineering (5.4 km), show the fare breakdown, and tap "Get my auto".
2. **Driver** (another phone or window): the request appears. Accept.
3. **Passenger:** "Scan auto QR". On the scan page choose "A different auto" first, which gives a red warning, then "My auto", which is green. Start the ride.
4. **Driver:** End ride.
5. **Passenger:** "No, asked for more", type a bigger amount, and report it.
6. **Police:** the complaint is on the dashboard with driver, ride and extra amount filled in. Warn the driver.
7. **Passenger:** the complaint now shows Solved. **Admin:** the audit trail shows every step.

To start again: Admin, Accounts, "Start the demo again".

## The brief's 12 deliverables

| Deliverable | Where |
|---|---|
| Working web application | Phone and computer, English and Kannada |
| Driver and vehicle registration | Log in, Register as an auto driver. Officer: Approvals |
| Passenger interface | Book, Stands, Scan, My rides, Report |
| Prepaid booking | Book. The nearest free verified driver is asked first, then the next |
| Fare management | Admin: Fares. Old rates are kept. The longest trip (10 km) is set here too |
| QR verification | Scan, and Officer: Drivers, QR codes |
| Trip management | Driver: Rides now, My rides. Passenger: receipt |
| Police administration | Drivers and autos, Permits, Inspect |
| Grievances | Report, My complaints. Officer: Complaints |
| Monitoring dashboard | Officer: Dashboard |
| Reports | Officer: Reports, with files for Excel |
| Demonstration | Sample Shivamogga data, steps above |

## How it is built

- `public/core.js`: every rule (fares, matching, permissions, complaints, audit). The server runs it, so a phone cannot skip a rule.
- `server.js`: Node.js web server with a SQLite database in `data/`. Live updates use server-sent events. No packages to install.
- `public/`: the screens, in plain JavaScript. Leaflet (map), jsQR (scan) and qrcode-generator are included in `public/vendor`.
- `public/pois.js`: 397 hotels, shops, hospitals, temples, banks, colleges and areas in Shivamogga from OpenStreetMap (© OpenStreetMap contributors, ODbL), so place search works without internet and sends nothing out. Refresh it with `node tools/fetch-places.js`.
- Place search: the app's own places and spots come first and work offline. After 3 letters it also asks the OpenStreetMap search (Photon, by Komoot) for streets, areas and buildings in Shivamogga, shown under More places. Only the typed words are sent, never the passenger's position, name or number. On the laptop server the server asks for the phone; on Netlify the browser asks directly.
- Current location: if the passenger has already allowed location, the pickup is filled in on its own; otherwise the Current location button asks.
- `public/roadnet.js`: the drivable roads of Shivamogga (35,500 points, one-way streets marked) from OpenStreetMap. Routes to hotels, shops, map pins and your location follow these roads, and their fare uses the road distance. Trips between the listed places keep their published distances. Refresh it with `node tools/fetch-roads.js`.
- `npm test` checks the rules. `npm run online` makes a copy that runs without a server.

**Security:** passwords are hashed with scrypt, roles are checked on the server for every request, five wrong passwords lock a number for 10 minutes, QR codes hold only a random reference, driver and passenger phone numbers show only during a ride, every police and admin action goes to the audit trail, and the database is copied to `data/backups` each day.

## Not real yet

- **Payment** is a demo. No money moves.
- **Mobile numbers** are not checked by SMS.
- **Officer checks are done by eye.** There is no link to RTO, Sarathi, Vahan or the challan system.
- **Fares** (₹40 for 1.5 km, ₹20 per km, night 1.5 times) come from local news. Confirm them with the transport authority. The admin can change them.
- **The 10 km limit** is this project's own rule, not a quoted regulation. **Permit areas** need the RTO's confirmation. The brief's example trip to Kuvempu University is over the limit, so the app refuses it.
- **Distances** between the listed places are road distances from OpenStreetMap (OSRM, 29 December 2026), not measured on the ground. Trips to or from any other point (a hotel, a shop, a map pin or your location) are measured along the roads in public/roadnet.js. Those marked "about" are estimates: trips to or from Shivappa Nayaka Circle, which the OSRM map does not have, and points far from any road. Map data © OpenStreetMap contributors.
- **Kannada** should be read once by a Kannada speaker.

## Netlify stays the same as GitHub

`.github/workflows/netlify.yml` runs on every push to `main`: it runs the tests, builds the browser-only demo (`npm run online`) and deploys it to Netlify as production. If a test fails, nothing is deployed. One-time setup in the GitHub repository, under Settings → Secrets and variables → Actions: add `NETLIFY_AUTH_TOKEN` (a personal access token from Netlify, User settings → Applications) and `NETLIFY_SITE_ID` (Netlify → your site → Site configuration → Site ID). If the Netlify site is also linked to this repository in Netlify, turn off Netlify's own builds so the site is not built twice. The workflow can also be started by hand from the Actions tab.

## Running it for real

Set `DEMO=0`, `ADMIN_PHONE` and `ADMIN_PASSWORD`, use a new `DATA_DIR`, and put it behind HTTPS (needed for the in-page camera and GPS on phones). Set `PUBLIC_URL` to the site address so that QR stickers point to it. Print stickers only after that.
