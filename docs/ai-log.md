AI log
Every time you give an AI tool a significant prompt, add an entry. Three lines each. "Nothing was wrong" is allowed, but it is rarely true. Your instructor will read this.

Build 1
Prompt 1: Build 1 prompt (docs/build-1.md)

What I asked: No. 1
We are starting the Event Ticketing capstone in plain JavaScript (ES modules,
Node 22.13 or newer, no outside packages). It runs in the terminal only: no
server, no database. Read README.md and docs/build-1.md before you write
anything.

Create these files, and set "type": "module" in package.json.

1. src/domain/errors.js: a DomainError class that extends Error and carries a
   machine-readable code (for example VALIDATION, NOT_FOUND, SOLD_OUT).

2. src/domain/ids.js: newId() and newReference(). Use node:crypto, never
   Math.random. A reference is a short, readable booking code that is safe to
   read aloud.

3. src/domain/waitlistQueue.js: a first-in-first-out Queue class built as a
   linked list, with private fields. enqueue, dequeue, peek and size must all
   be fast (O(1)). Do not use array.shift().

4. src/domain/inventory.js: createStore(), createEvent, addTier, bookTickets,
   cancelBooking, findBookingByReference and joinWaitlist.
   - A booking is for 1 to 10 tickets from one tier.
   - If there are not enough seats, throw SOLD_OUT and change nothing.
   - Cancelling releases the seats. Cancelling twice is an error.
   - Find a booking by its reference in O(1) with a Map.

5. scripts/demo.js: tells the whole story. An event sells out, a booking is
   refused, two people join the waitlist, a booking is cancelled, and the next
   person in line is named.

6. scripts/benchmark-lookup.js: compares Map.get with Array.find over many
   bookings and prints both timings. Add "demo" and "benchmark" scripts to
   package.json.

Rules: money is whole cents (never decimals); validate every input and throw a
DomainError with a code; a failed booking must not change anything. When you
are done, list every file you created and any rule from this prompt that you
were unsure about.


What came back:
Created these files:
- [package.json](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/package.json)
- [errors.js](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/src/domain/errors.js)
- [ids.js](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/src/domain/ids.js)
- [waitlistQueue.js](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/src/domain/waitlistQueue.js)
- [inventory.js](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/src/domain/inventory.js)
- [demo.js](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/scripts/demo.js)
- [benchmark-lookup.js](C:/Users/Dozzy Group Nig/Documents/Codex/2026-11-24/we-are-starting-the-event-ticketing/scripts/benchmark-lookup.js)
npm run demo completed the requested story. npm run benchmark compared 500 lookups among 100,000 bookings; in this run, Map.get took 0.435 ms and Array.find took 705.970 ms.

The only design choices I had to make were an 8-character reference format (XXXX-XXXX) that excludes easily confused characters, and storing waitlist entries as attendee names. The course documents also call for an AI log entry and a build-1 branch/PR workflow; those are outside the requested file list and were not created here.


What was wrong (or "nothing"): Nothing


Prompt 2:

What I asked: No. 2
Give me a step by step guide on how to add these created files on my VS CODE


What came back:
Here’s how to add the files to your Event Ticketing project in VS Code.
1. Open the project folder
In VS Code, choose File → Open Folder… and open your project folder:

C:\Users\Dozzy Group Nig\Documents\Codex\2026-11-24\we-are-starting-the-event-ticketing
2. Create the folders
In the Explorer panel, create these folders if they don’t already exist:
src
└── domain

scripts
Right-click the project folder or a parent folder, select New Folder, and create them one at a time.
3. Create the files
Right-click each folder, select New File, and create:
package.json
src/domain/errors.js
src/domain/ids.js
src/domain/waitlistQueue.js
src/domain/inventory.js
scripts/demo.js
scripts/benchmark-lookup.js
The files created for you are already saved in the project folder from step 1. If you opened that folder, they should appear in VS Code’s Explorer. If they don’t, click the Explorer’s Refresh button or reopen the folder.
4. Run the demo
Open Terminal → New Terminal in VS Code. Make sure the terminal is in the project folder, then run:
npm run demo
You should see Ada book tickets, Bayo’s oversized booking refused with SOLD_OUT, two people join the waitlist, Ada cancel, and Chi named next in line.
5. Run the benchmark
In the same terminal, run:
npm run benchmark
It prints the timings for looking up bookings with Map.get and Array.find.

If VS Code says npm or node is not recognized, check that Node.js is installed by running node --version. The project instructions require Node 22.13 or newer.


What was wrong (or "nothing"): Nothing



Prompt 3:

What I asked: No. 3
this is my error when i type npm run demo:"PS C:\Users\Dozzy Group Nig\OneDrive\Desktop\my2026dsa-project> npm run demo
npm error Missing script: "demo"
npm error
npm error To see a list of scripts, run:
npm error   npm run
npm error A complete log of this run can be found in: C:\Users\Dozzy Group Nig\AppData\Local\npm-cache\_logs\2026-11-27T00_31_27_387Z-debug-0.log"

and I want to use my own folders


What came back:
That error means the folder you’re in doesn’t have a package.json with a demo script. Your terminal is currently in:

C:\Users\Dozzy Group Nig\OneDrive\Desktop\my2026dsa-project

The files I created are in a different folder:

C:\Users\Dozzy Group Nig\Documents\Codex\2026-11-24\we-are-starting-the-event-ticketing

In VS Code, open the folder where the files are saved: File → Open Folder…, then select that we-are-starting-the-event-ticketing folder. Open a new terminal in VS Code and run:
npm run demo
To use your existing my2026dsa-project folder instead, copy package.json, src\domain\ and scripts\ from the Codex folder into it, then run the command there.

Also, don’t type a trailing \ after npm run demo; enter just the command.



That works. Keep using C:\Users\Dozzy Group Nig\OneDrive\Desktop\my2026dsa-project as your project folder; the files just need to be copied there.
1. Open File Explorer and go to the folder where the files were created:
   C:\Users\Dozzy Group Nig\Documents\Codex\2026-11-24\we-are-starting-the-event-ticketing
2. Copy package.json and the scripts and src folders.
3. Go to your project folder:
   C:\Users\Dozzy Group Nig\OneDrive\Desktop\my2026dsa-project
   Paste the items there. If Windows asks whether to replace package.json or merge folders, check first: keep a copy of your existing package.json, and merge scripts and src so you don’t overwrite other project files.
4. In VS Code, choose File → Open Folder… and open my2026dsa-project.
5. Open Terminal → New Terminal. Confirm the prompt ends with my2026dsa-project, then run:
   npm run demo
   Run the benchmark with:
   npm run benchmark
The package.json in your project needs "type": "module" and these scripts: "demo": "node scripts/demo.js" and "benchmark": "node scripts/benchmark-lookup.js".



What was wrong (or "nothing"):
Because I did not work directly with the folder created for me by the AI but created my own folders and files but copied all the codes into my file,  npm run demo did not run but displayed error :"npm error Missing script: "demo"
npm error
npm error To see a list of scripts, run:
npm error   npm run
npm error A complete log of this run can be found in: C:\Users\Dozzy Group Nig\AppData\Local\npm-cache\_logs\2026-11-27T00_31_27_387Z-debug-0.log" 

What I did to correct the error:
In my package.json file, I changed type to "module" and added scripts demo.js and benchmark-lookups,js


## Build 2: search, sorting and first tests

Prompt 1 
What I asked: We are building Build 2 of the Event Ticketing capstone, in plain JavaScript
(ES modules, Node 22.13 or newer, no outside packages). Read README.md,
docs/user-stories.md, docs/build-2.md and everything in src/domain/ before you write
anything.

Add the following. Do not change what already works.

1. src/domain/sorting.js: mergeSort(items, compare). Write the merge sort
   yourself. Do NOT call Array.prototype.sort. It must be stable (equal items
   keep their original order), it must return a NEW array, and it must never
   modify the one it was given.

2. In inventory.js: publishEvent(store, eventId) and
   listEventSummaries(store, { publishedOnly = true }). Publishing an event
   with no ticket tiers is an INVALID_STATE error. Drafts are hidden from the
   public list.

3. src/domain/eventSearch.js, pure functions only (events in, new list out):
   - filterEvents(summaries, { q, city, from, to, maxPriceCents, onlyAvailable })
     q matches title or venue, ignoring case. city matches exactly, ignoring
     case. from and to are inclusive, and a date-only 'to' includes that whole
     day. maxPriceCents compares with the cheapest tier. Events with no tiers
     are left out of price filters. A bad date or a price that is not a whole
     number is a VALIDATION error.
   - sortEvents(summaries, sortBy) where sortBy is 'date' (earliest first),
     'price' (cheapest first, no price last) or 'availability' (most seats
     left first). Always break ties by title, then id. Use your mergeSort.
     An unknown sortBy is a VALIDATION error.
   - searchEvents(summaries, criteria, sortBy) = filter, then sort.

4. Tests using node:test and node:assert/strict, in test/. One test for every
   acceptance criterion for S02, S03, S05 and S06 in docs/build-2.md, and
   one for each S04 criterion about publishing that our class wrote.
   Include: the original list is unchanged after sorting and filtering, the
   sort is stable, an empty list, and every error code.

5. Add an "npm test" script to package.json.

Rules: money is whole cents; dates are ISO strings; errors are DomainError with
a code; no mutation of inputs. When you are done, list every file you changed
and any rule from this prompt that you were unsure about.

That is: Implement Build 2 search/filter/sort with a stable merge sort, event publishing summaries, the first automated tests, and the `npm test` script. I used sensible defaults for the three S04 publish/unpublish criteria.

**What came back:** Added domain search and sorting, publish/unpublish operations, and tests for event creation, ticket tiers, search criteria, booking rules and the stable sort.

**What I found and changed during review:** I added the S04 criteria to `docs/build-2.md`, made date parsing reject invalid calendar dates, ensured a failed booking checks its total before changing sold-seat counts, and added a public-list check for unpublishing. I also added tests for a missing city, no-tier price filtering, empty inputs and filter immutability.

**Unresolved rules:** None. The S04 defaults are: an event needs at least one tier to publish; publishing adds it to the public list; unpublishing hides it from the public list while keeping it available to the organizer.




Prompt 2

What I asked: n branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean

What came out:

Build 2 is complete: all 37 tests passed, the demo and benchmark ran, the pull request was merged, and your local main is up to date and clean.

Before starting Build 3, create its branch from main:
git switch -c build-3
Paste the output, then send me your Build 3 prompt. I’ll guide you step by step while you make the changes yourself.



Prompt 3
What I asked: Switched to a new branch 'build-3'


What came out:
You’re on the new build-3 branch. Send me your Build 3 prompt and the relevant Build 3 instructions when you’re ready. I’ll walk you through it step by step while you make the changes.

## Build 3 AI log

### 1. Find the Build 3 prompt

**What I asked:**  
“With the above attached files for build 3, find the prompt.”

**What came out:**  
The Build 3 prompt was identified. It requires architecture diagrams, a booking state machine, a small HTTP router and server, a configurable port, tests, and error responses that do not expose stack traces.

**What went wrong:**  
Nothing went wrong.

### 2. Confirm the Build 3 branch

**What I asked:**  
“How do I know that I am on my build 3 branch?”

**What came out:**  
I was told to check the branch name in my terminal. I confirmed that I was on the Build 3 branch.

**What went wrong:**  
Nothing went wrong.

### 3. Create the architecture document

**What I asked:**  
“I have created and added the file `docs/architecture.md` and saved it.”

**What came out:**  
I was guided to add the layers diagram and a sentence describing what each layer may and may not do.

**What went wrong:**  
Nothing went wrong.

### 4. Add the data model diagram

**What I asked:**  
“Done, let’s add the booking life cycle diagram.”

**What came out:**  
I was given a Mermaid entity relationship diagram for users, events, ticket tiers, and bookings to add to `docs/architecture.md`.

**What went wrong:**  
Nothing went wrong.

### 5. Add the booking life cycle diagram

**What I asked:**  
“Done, let’s move on to the booking state machine.”

**What came out:**  
I was given a Mermaid state diagram showing the allowed booking status transitions and the final states.

**What went wrong:**  
Nothing went wrong.

### 6. Create the booking state machine

**What I asked:**  
“Done, let’s move on to the booking state machine.”

**What came out:**  
I was guided to create `src/domain/bookingStateMachine.js` with `canTransition` and `assertTransition`.

**What went wrong:**  
The first suggested `DomainError` call used the wrong argument order for my project’s constructor.

### 7. Correct the DomainError argument order

**What I asked:**  
“These are my `errors.js` codes: `DomainError` takes `(code, message, details = {})`.”

**What came out:**  
The `assertTransition` error was corrected to pass `'INVALID_TRANSITION'` first, followed by the message.

**What went wrong:**  
The original code example assumed the constructor took `(message, code)`. Checking my existing `errors.js` revealed the mismatch, and the call was corrected.

### 8. Check the state machine functions

**What I asked:**  
I shared my `canTransition` and `assertTransition` functions for review.

**What came out:**  
I was told the functions were correct, provided the import and transition table were also present.

**What went wrong:**  
Nothing went wrong after correcting the constructor argument order.

### 9. Ask where to paste the transition table

**What I asked:**  
“Where do I paste this: `import { DomainError } ...` and the transitions object?”

**What came out:**  
I was told to put the import at the top of `src/domain/bookingStateMachine.js`, followed by the transitions object, then the two exported functions.

**What went wrong:**  
Nothing went wrong.

### 10. Write booking state machine tests

**What I asked:**  
“Done. Write the tests for every allowed and illegal move.”

**What came out:**  
I was given tests for all allowed transitions and representative illegal transitions, including unknown state names.

**What went wrong:**  
The test file was initially created in `src/domain/test` instead of the project’s top-level `test` folder. Node then looked for the module at an incorrect path.

### 11. Fix the state machine test location

**What I asked:**  
I shared the `ERR_MODULE_NOT_FOUND` output from `npm test`.

**What came out:**  
I was told to move `bookingStateMachine.test.js` into the project’s top-level `test` folder and check the relative import.

**What went wrong:**  
The test file was in the wrong folder. After moving it, all 39 tests passed.

### 12. Create the HTTP router

**What I asked:**  
I continued with the router step and confirmed the file was ready.

**What came out:**  
I was guided to create `src/http/router.js` with method/path matching and support for named `:params`.

**What went wrong:**  
Nothing went wrong in the router implementation.

### 13. Write router tests

**What I asked:**  
I confirmed the router file was ready and then added the router tests.

**What came out:**  
I was given tests for matching a method and exact path, extracting a named parameter, and rejecting a wrong method or path.

**What went wrong:**  
The first test run could not find `src/http/router.js` because the file had not been saved in the expected location. After correcting the file location, all 42 tests passed.

### 14. Create the HTTP app

**What I asked:**  
I created `src/http/app.js` and shared the contents of `src/domain/validation.js` and `src/http/router.js`.

**What came out:**  
I was given an HTTP app using `node:http`, including `/health`, JSON responses, JSON error handling, and static file serving constrained to `public/`.

**What went wrong:**  
Nothing went wrong when creating the file.

### 15. Test the real `/health` request

**What I asked:**  
I said `src/http/app.js` was saved.

**What came out:**  
I was given a `node:test` test that starts a temporary HTTP server, requests `/health`, checks the JSON response, and closes the server.

**What went wrong:**  
Nothing went wrong. The test passed.

### 16. Test unknown API routes and malformed JSON

**What I asked:**  
I was guided to add tests for an unknown `/api` route and malformed JSON.

**What came out:**  
I added tests expecting JSON 404 and JSON 400 responses.

**What went wrong:**  
The malformed JSON test initially received 404 instead of 400. The app checked for a matching route before parsing the request body. I moved body parsing before the route-match branch; the test then passed.

### 17. Test static path safety

**What I asked:**  
I shared the static-file serving function and confirmed I was ready to move forward.

**What came out:**  
I was asked to add a traversal test to make sure the server did not serve a file outside `public/`.

**What went wrong:**  
The pasted regular expression looked altered in chat, so I checked the actual line in VS Code. The path safety test later passed.

### 18. Configure and start the server

**What I asked:**  
I created `src/config.js` and `src/server.js`.

**What came out:**  
I was given configuration code using `PORT` with a default of `3000`, server startup code, and instructions to add a `start` script to `package.json`.

**What went wrong:**  
My first `/health` request could not connect because the server was not running in a terminal at that time. I started it with `npm start`, kept that terminal open, and sent the request from another terminal.

### 19. Verify the server and run tests

**What I asked:**  
I reported that the `/health` request displayed `status: ok`, then shared the test output.

**What came out:**  
The server response confirmed `/health` worked. The test suite passed, and I was guided to check static file path safety.

**What went wrong:**  
Nothing went wrong after keeping the server running while making the request.

### 20. Investigate a blank terminal

**What I asked:**  
“I cannot see what is being displayed in my terminal; it is running but seeing blank.”

**What came out:**  
I was told to stop a running server with Ctrl+C or open a new terminal, confirm the terminal was in the project folder, and rerun the test command.

**What went wrong:**  
The terminal display was blank until I shut down and restarted my laptop. After restarting, output appeared normally.

### 21. Confirm the final Build 3 tests

**What I asked:**  
I shared the final `npm test` output.

**What came out:**  
The full suite passed: 46 tests, 0 failures. This included the HTTP health check, JSON 404, malformed JSON 400, static path safety, router tests, and booking state machine tests.

**What went wrong:**  
Nothing went wrong in the final test run.

### 22. Check Git status and prepare to commit

**What I asked:**  
I shared `git status` showing Build 3 files staged and `docs/ai-log.md` and `docs/build-1.md` unstaged.

**What came out:**  
I was told to keep the unrelated documentation files unstaged, confirm the `start` script was included, and commit only the staged Build 3 files.

**What went wrong:**  
Nothing went wrong with staging Build 3. Git showed two separate documentation files still modified and unstaged.

### 23. Push Build 3

**What I asked:**  
I shared the later `git status`, which showed no staged changes and only `docs/ai-log.md` and `docs/build-1.md` modified.

**What came out:**  
I was told the Build 3 commit likely succeeded and given the command `git push -u origin build-3` to publish it.

**What went wrong:**  
Nothing went wrong with the Build 3 files shown by that status. The two documentation changes remained unstaged and were not included in the commit.      



## Build 4 AI log

### 1. Start Build 4

**What I asked:**  
I shared the Build 4 prompt: build a REST API in plain JavaScript with an in-memory repository, event and booking services, a mock payment gateway, API routes, curl examples, and real HTTP tests.

**What came out:**  
I was asked to run the existing tests first and share the Build 4 acceptance criteria and architecture layer rules before coding.

**What went wrong:**  
Nothing went wrong.

### 2. Check the existing tests

**What I asked:**  
I shared the `npm test` output from the start of Build 4.

**What came out:**  
The baseline was confirmed green: 46 tests passed and 0 failed.

**What went wrong:**  
Nothing went wrong.

### 3. Share Build 4 acceptance criteria

**What I asked:**  
I shared the S07 payment criteria and noted that the S04 and S06 criteria referred to Build 2.

**What came out:**  
I was asked to provide the S04 and S06 criteria from `docs/build-2.md`.

**What went wrong:**  
The S04 section was still an empty class-work placeholder. We proceeded with sensible defaults: publishing an event with at least one tier, unpublishing a published event, and rejecting publication when the event has no tiers.

### 4. Share the architecture layer rules

**What I asked:**  
I shared the architecture rules: routes call services, services call domain rules and repositories, and layers do not call upwards.

**What came out:**  
The layer responsibilities were confirmed, and I was asked for the existing inventory implementation before adding the repository.

**What went wrong:**  
Nothing went wrong.

### 5. Share the S04 and S06 criteria

**What I asked:**  
I shared the S04 placeholder and the S06 booking rules: bookings must use whole cents, quantities must be 1–10, and a failed sold-out booking must change nothing.

**What came out:**  
Sensible S04 criteria were proposed based on the existing Build 2 behavior.

**What went wrong:**  
S04 did not contain three written criteria, so we used the agreed sensible defaults.

### 6. Share inventory code

**What I asked:**  
I pasted a file that I thought was `src/domain/inventory.js`.

**What came out:**  
It was identified as an inventory test file, not the implementation. I was shown how to open `src/domain/inventory.js` in VS Code.

**What went wrong:**  
I initially copied the wrong file. I then pasted the actual inventory implementation.

### 7. Create the memory repository

**What I asked:**  
I shared the current inventory implementation and confirmed `src/repositories/memory.js` was created.

**What came out:**  
I was given an in-memory repository with async methods for saving and retrieving events, tiers, and bookings. It uses Maps and keeps its storage inside the repository.

**What went wrong:**  
Nothing went wrong.

### 8. Start the event service

**What I asked:**  
I confirmed `memory.js` was ready and shared the event search and sorting source.

**What came out:**  
The search and sorting APIs were identified. I was guided to create `src/services/eventService.js`.

**What went wrong:**  
I first pasted `eventSearch.js` when asked for both search and sorting files. I then shared `sorting.js` separately.

### 9. Create the event service

**What I asked:**  
I confirmed `eventService.js` was created.

**What came out:**  
I was given service code for creating events and tiers, publishing and unpublishing events, and listing published events using the existing domain search and sorting rules.

**What went wrong:**  
Nothing went wrong during this step.

### 10. Create the booking service

**What I asked:**  
I confirmed `bookingService.js` was created.

**What came out:**  
I was given service code for booking tickets, paying, and cancelling. It validates inputs, checks event publication and tier capacity, uses the booking state machine, verifies booking ownership, and calls an injected payment gateway.

**What went wrong:**  
Nothing went wrong during this step.

### 11. Create the mock payment gateway

**What I asked:**  
I confirmed the `src/lib` folder and `mockPaymentGateway.js` file were created.

**What came out:**  
I was given an async gateway that returns success or a decline based on a flag and never receives a card number.

**What went wrong:**  
Nothing went wrong.

### 12. Connect dependencies in the server

**What I asked:**  
I pasted my existing `src/server.js`.

**What came out:**  
I was guided to create the in-memory repository, payment gateway, and services in `server.js`, then pass the services into `createApp`.

**What went wrong:**  
Nothing went wrong.

### 13. Add API routes

**What I asked:**  
I pasted my existing `src/http/app.js`.

**What came out:**  
I was guided to add routes for creating events and tiers, publishing and unpublishing, searching events, booking, paying, and cancelling. The routes pass `x-user-id` to the services and keep business rules in the service layer.

**What went wrong:**  
The first API test reported 404 for event creation because the POST API route was missing from the app code at that point. I added the route registrations inside `createApp`.

### 14. Run the API test

**What I asked:**  
I shared the result showing the Build 4 API integration test failed while the older 46 tests still passed.

**What came out:**  
The failure was traced to the request for `POST /api/events`, which returned 404 instead of 201. I was guided to check the route registration and add the missing API routes.

**What went wrong:**  
The test initially failed because the route was not registered. After adding the route code and saving `app.js`, the test progressed further.

### 15. Correct the HTTP status for unauthorized payment

**What I asked:**  
I shared a test result where the wrong attendee’s payment request returned 500 instead of the expected 403.

**What came out:**  
The app’s error handler was updated to map `FORBIDDEN` to HTTP 403, `PAYMENT_DECLINED` to 402, validation errors to 400, and other domain errors to appropriate status codes while keeping the common JSON error shape.

**What went wrong:**  
The app initially mapped only bad JSON and oversized payload errors. Other domain errors fell through to 500. Adding the missing mappings fixed the test.

### 16. Confirm the API tests

**What I asked:**  
I shared the updated test results after correcting the error mapping.

**What came out:**  
The full suite passed: 47 tests, 0 failures.

**What went wrong:**  
Nothing went wrong after the error mapping was fixed.

### 17. Create API examples

**What I asked:**  
I created `docs/api-examples.md` and asked for help understanding how to replace `EVENT_ID`, `TIER_ID`, and `BOOKING_REFERENCE`.

**What came out:**  
I was given curl examples for creating an event and tier, publishing, searching, booking, trying a declined payment, retrying successfully, cancelling, and unpublishing. I was shown that each placeholder should be replaced by the ID or reference returned by the earlier request.

**What went wrong:**  
The initial curl JSON command failed in PowerShell with `BAD_JSON`.

### 18. Send JSON from PowerShell

**What I asked:**  
I shared the `BAD_JSON` error from the first curl request.

**What came out:**  
I was guided to use PowerShell’s `Invoke-RestMethod` with `ConvertTo-Json`, which successfully created the event.

**What went wrong:**  
PowerShell passed the curl JSON body in a form the server could not parse. Using `Invoke-RestMethod` and `ConvertTo-Json -Compress` corrected it.

### 19. Add a tier and publish the event

**What I asked:**  
I shared the event creation response and then the tier creation response.

**What came out:**  
I was guided to use the saved event ID to create the tier, then publish the event. The event status displayed `published`.

**What went wrong:**  
At one point I pasted two PowerShell commands together, causing a parser error. Running each command at a separate prompt fixed it.

### 20. Book tickets and fix the tier ID

**What I asked:**  
I shared a 400 Bad Request while trying to book tickets.

**What came out:**  
I was guided to inspect the JSON request body and the API error. The body showed `"tierId":null`, and the server reported `VALIDATION: tierId is required`.

**What went wrong:**  
The tier ID variable was empty in the current PowerShell session, and `$tier.id` was not correctly inserted into the hashtable. I assigned the known tier ID to `$tierId`, checked the generated JSON, and then submitted the booking successfully.

### 21. Pay for the booking

**What I asked:**  
I shared the pending booking response.

**What came out:**  
I was guided to send a payment request using the booking reference and the same `x-user-id`. The response status became `paid`.

**What went wrong:**  
Nothing went wrong.

### 22. Run final tests and stage Build 4

**What I asked:**  
I shared the final test results and then the `git status` output.

**What came out:**  
The full suite passed: 47 tests and 0 failures. I was guided to stage the Build 4 API, service, repository, gateway, documentation, and test files, including `docs/ai-log.md`.

**What went wrong:**  
Nothing went wrong.

### 23. Commit and push Build 4

**What I asked:**  
I shared the staged file list, then asked what `git push -u origin build-4` means and shared its output.

**What came out:**  
I was guided to commit the staged Build 4 work and push the `build-4` branch. The push succeeded and Git printed a link to create the pull request.

**What went wrong:**  
Nothing went wrong.

### 24. Create and merge the Build 4 pull request

**What I asked:**  
I asked for a pull request description and later confirmed the pull request was merged successfully.

**What came out:**  
I was given a suggested title and description. After the merge, I was guided to fetch from GitHub, switch to `main`, pull the merged changes, and create the next branch.

**What went wrong:**  
Nothing went wrong.

### 25. Update main and start Build 5

**What I asked:**  
I shared the successful fetch and pull output, then confirmed the new branch name `build-5`.

**What came out:**  
The local `main` branch was confirmed up to date with `origin/main`, and I confirmed I was starting Build 5 on its own branch.

**What went wrong:**  
Nothing went wrong.

## Build 5 AI log

### 1. Start Build 5

**What I asked:**  
I shared the Build 5 prompt. Prompt 1 asks to migrate from the in-memory repository to SQLite, add a schema and connection, implement a SQLite repository, seed the database, and demonstrate the overselling problem without fixing it. Prompt 2 asks to fix overselling with an atomic SQL update and add a regression test.

**What came out:**  
I was asked to check my branch, Node version, and existing test results before making changes.

**What went wrong:**  
I was on `main`, not `build-5`. I switched to `build-5` and confirmed the working tree was clean before continuing.

### 2. Check the starting environment

**What I asked:**  
I shared the output of `git branch --show-current`, `node --version`, and `npm test`.

**What came out:**  
The baseline test suite passed: 47 tests passed, 0 failed. My Node version was `v22.15.0`, which supports `node:sqlite`.

**What went wrong:**  
Nothing went wrong after switching to the correct branch.

### 3. Check the repository interface

**What I asked:**  
I shared the contents of `src/repositories/memory.js`.

**What came out:**  
The existing repository methods were identified so the SQLite repository could use the same interface: `saveEvent`, `getEventById`, `listEvents`, `saveTier`, `getTierById`, `listTiersByEventId`, `saveBooking`, `getBookingById`, `getBookingByReference`, and `listBookings`.

**What went wrong:**  
Nothing went wrong.

### 4. Add the SQLite schema

**What I asked:**  
I confirmed that `src/db/schema.sql` was saved.

**What came out:**  
The schema was designed with tables for users, events, ticket tiers, and bookings. It includes primary keys, foreign keys, unique constraints, and checks, including `sold >= 0 AND sold <= capacity`.

**What went wrong:**  
Nothing went wrong.

### 5. Add and check the SQLite connection

**What I asked:**  
I confirmed that `src/db/connection.js` was saved and shared the result of opening the database.

**What came out:**  
The connection module opened a persistent SQLite database, enabled foreign keys, and applied the schema. The database check listed all four tables: `bookings`, `events`, `ticket_tiers`, and `users`.

**What went wrong:**  
Node printed an experimental warning for `node:sqlite`. This was expected for the installed Node version and did not stop the database from working.

### 6. Implement the SQLite repository

**What I asked:**  
I confirmed that `src/repositories/sqlite.js` was saved.

**What came out:**  
I was given an SQLite repository with async methods matching the memory repository. The SQL uses `?` placeholders for values.

**What went wrong:**  
Nothing went wrong during the initial repository implementation.

### 7. Connect the server and seed the database

**What I asked:**  
I confirmed that `src/server.js` was changed to create the SQLite connection and repository, and that `scripts/seed.js` plus the `seed` package script were added.

**What came out:**  
The server was wired to SQLite. The seed script created a published demo event and a ticket tier when the database had no events, and skipped seeding when events already existed.

**What went wrong:**  
Nothing went wrong. Running `npm run seed` twice showed that the second run skipped because the database already contained an event.

### 8. Reproduce overselling before fixing it

**What I asked:**  
I added `scripts/oversell-demo.js` and the `oversell` script, then ran `npm run oversell`.

**What came out:**  
The demo made 50 simultaneous booking requests for a one-seat tier. Before the fix, it reported:
- 50 requests
- 50 successful bookings
- 50 seats across those bookings
- SQLite tier sold counter: 1

This reproduced the overselling problem: 50 booking records claimed the single seat even though the stored counter was 1.

**What went wrong:**  
The first implementation allowed several requests to read the same available-seat value before any of them saved their updates. The booking records therefore disagreed with the tier’s sold counter.

### 9. Add an atomic seat reservation

**What I asked:**  
I followed Prompt 2 and added `reserveSeats` to the SQLite repository, using a conditional SQL update that increases `sold` only when the requested quantity fits within capacity.

**What came out:**  
The repository method returns `true` when one row was updated and `false` when no row matched the availability condition.

**What went wrong:**  
Nothing went wrong with the SQL change.

### 10. Update booking and memory repository behavior

**What I asked:**  
I updated `bookingService.js` to use `repository.reserveSeats` and added a matching `reserveSeats` method to the memory repository.

**What came out:**  
The booking service now throws `SOLD_OUT` if the repository reports that no seats were reserved. The memory repository supports the same interface so the existing API tests can continue using it.

**What went wrong:**  
Nothing went wrong; the existing 47 tests passed after this change.

### 11. Show the oversell demo after the fix

**What I asked:**  
I ran `npm run oversell` again after adding the atomic reservation.

**What came out:**  
The demo reported:
- 50 requests
- 1 successful booking
- 1 seat across successful bookings
- SQLite tier sold counter: 1

**What went wrong:**  
Nothing went wrong. The result matched the one-seat capacity.

### 12. Add the oversell regression test

**What I asked:**  
I created `test/oversell.test.js` for 50 simultaneous booking attempts against one seat.

**What came out:**  
The test uses a fresh in-memory SQLite database and asserts exactly 1 successful booking, 49 `SOLD_OUT` errors, a sold counter of 1, and one saved booking.

**What went wrong:**  
Nothing went wrong. The regression test passed and would fail if the atomic reservation were removed.

### 13. Run the full test suite

**What I asked:**  
I shared the final `npm test` output.

**What came out:**  
All 48 tests passed with 0 failures, including the 50-request oversell test.

**What went wrong:**  
Node printed the experimental `node:sqlite` warning during the test run, but the test passed.

### 14. Check the SQLite event list

**What I asked:**  
I ran `Invoke-RestMethod http://localhost:3000/api/events` and shared its output.

**What came out:**  
The API listed the seeded event and two oversell demo events. Each run of the demo creates another event, so repeated demo runs explain the duplicate demo entries.

**What went wrong:**  
I confirmed persistence across a restart: after stopping and restarting the server, the API still returned the seeded event and both oversell demo events. The demo creates a new event each time it runs, which explains why there are two oversell demo entries.


## Build 6 AI log

### 1. Start Build 6

**What I asked:**  
I shared the Build 6 prompt to create a plain HTML, CSS, and browser JavaScript website using mock data. It requires event search and filters, event details, ticket booking, a checkout countdown, and mock payment with retry after a decline.

**What came out:**  
I was asked to check the branch and working tree, run the existing tests, and share the API examples so the mock API could match the documented response shapes.

**What went wrong:**  
Nothing went wrong.

### 2. Check the starting branch and tests

**What I asked:**  
I shared the result of `git status`, `npm test`, and `node --version`.

**What came out:**  
I was on `build-6`, the working tree was clean, Node was `v22.15.0`, and the baseline suite passed: 48 tests, 0 failures.

**What went wrong:**  
Nothing went wrong.

### 3. Check API response shapes

**What I asked:**  
I pasted `docs/api-examples.md`.

**What came out:**  
The API examples showed that event lists are returned as `{ events: [...] }`, event details include tiers and seats left, bookings have a reference, and mock payment uses `paymentToken` values such as `tok_success` and `tok_declined`.

**What went wrong:**  
The previous Build 4 API used a `decline` flag, while the Build 6 API examples use payment tokens. The frontend mock API was written to follow the documented payment-token format.

### 4. Check Build 6 screen criteria

**What I asked:**  
I shared the acceptance criteria and screen checks from `docs/build-6.md`.

**What came out:**  
The screen must support searching, filtering, sorting, browsing ticket tiers, blocking sold-out tiers, showing a checkout hold countdown, and allowing another payment attempt after a decline.

**What went wrong:**  
Nothing went wrong.

### 5. Serve browser modules and styles correctly

**What I asked:**  
I confirmed that the browser pages needed to load JavaScript ES modules and CSS from the existing Node server.

**What came out:**  
I was guided to update `src/http/app.js` so static files use the correct MIME types for HTML, CSS, and JavaScript.

**What went wrong:**  
The earlier server served non-HTML static files as `application/octet-stream`, which could prevent browser modules and stylesheets from loading. The static-file content type mapping was updated.

### 6. Create the home page

**What I asked:**  
I confirmed that `public/index.html` was saved.

**What came out:**  
I was given a home page structure with labeled controls for search, city, maximum price, and sorting, plus a region for event cards.

**What went wrong:**  
Nothing went wrong while creating the page.

### 7. Create the event details page

**What I asked:**  
I confirmed that `public/event.html` was saved.

**What came out:**  
I was given an event details and checkout page structure with labeled tier and quantity controls, payment selection, a checkout summary, and a countdown display.

**What went wrong:**  
Nothing went wrong while creating the page.

### 8. Create the DOM helper and price formatter

**What I asked:**  
I confirmed that `public/js/ui.js` was created and later that the shared price formatter was added.

**What came out:**  
The helper builds DOM nodes and text without using `innerHTML`. The shared formatter displays whole-cent prices as Nigerian naira, for example, `250000` cents as `₦2,500`.

**What went wrong:**  
The first browser load showed that `home.js` imported `formatPrice`, but `ui.js` did not export it. I added the exported formatter to the correct `public/js/ui.js` file, saved, and hard-reloaded the page.

### 9. Add mock events and API functions

**What I asked:**  
I confirmed that `mockData.js` and `api.js` were saved.

**What came out:**  
The mock data contains published events and includes a sold-out VIP tier. The API module exports `listEvents`, `getEvent`, `createBooking`, and `pay`, returns promises, and keeps page data access in one module.

**What went wrong:**  
Nothing went wrong after correcting the missing `formatPrice` export.

### 10. Add page behavior and styling

**What I asked:**  
I confirmed that `home.js`, `event.js`, and `public/css/styles.css` were created.

**What came out:**  
The home page renders event cards and supports combined filters. The event page displays tiers, limits booking quantities, opens checkout with a countdown, and supports the mock payment choices. The stylesheet includes a clear sold-out style and focus indicators.

**What went wrong:**  
The stylesheet was created at `public/css/styles.css`, while the HTML initially referenced `/styles.css`. The stylesheet links were corrected to `/css/styles.css`.

### 11. View the home page in the browser

**What I asked:**  
I shared a screenshot of the page opened at `localhost:3000`.

**What came out:**  
The page loaded with its header and filter controls. The search field contained “Birth,” which did not match either mock event. Clearing the search displayed two events.

**What went wrong:**  
Initially no event cards appeared because the search query did not match the mock data. Clearing the filter resolved it. The browser also requested `/favicon.ico` and received 404; this did not affect the website.

### 12. Fix event page module loading

**What I asked:**  
I shared the browser console error that `home.js` could not import the named export `formatPrice` from `ui.js`.

**What came out:**  
I was guided to check the correct file path, add `export function formatPrice(...)` at the top level of `public/js/ui.js`, save, and hard-reload the browser.

**What went wrong:**  
The formatter was missing from the served `ui.js` module. Adding the export resolved the error, and the page displayed “2 events found.”

### 13. Check sold-out tiers and booking

**What I asked:**  
I shared screenshots of the Lagos Tech Meetup page and its ticket picker.

**What came out:**  
The page displayed the General tier with 65 seats left and the VIP tier clearly marked “Sold out.” The booking button remained disabled until a tier was selected. Selecting General allowed the booking flow to continue.

**What went wrong:**  
The disabled button was expected before selecting a tier; it was not a booking defect.

### 14. Check declined payment and retry

**What I asked:**  
I reported that “Pay now” was not working.

**What came out:**  
I was guided to check that checkout and its countdown appeared after booking, then test the declined token. The page displayed: “Payment was declined. Choose the successful mock payment option and try again.” The checkout stayed open so I could retry, and successful payment later confirmed booking `MOCK0001`.

**What went wrong:**  
At first, the payment button appeared disabled and the countdown was not visible, so the booking flow was restarted from the event page. The browser console also displayed an asynchronous listener/channel message; the payment flow later worked, and the declined and successful results were confirmed.

### 15. Check combined filters

**What I asked:**  
I said each filter behaved as expected, though I initially thought one search had to be selected at a time.

**What came out:**  
It was clarified that the sort menu selects one sort mode at a time, while the search, city, and maximum-price filters can be combined. I confirmed that combined filtering worked.

**What went wrong:**  
Nothing went wrong; this was a clarification about how filters and sorting are intended to work.

### 16. Fix the displayed seat count after booking

**What I asked:**  
Before running `npm test`, I noticed the General seats-left count did not decrease after booking.

**What came out:**  
I was guided to refresh the event data from the mock API after a booking succeeds, then rerender the event page.

**What went wrong:**  
The mock API updated its source data, but the event page was displaying an earlier copied event object. Refreshing the event via `getEvent` after booking fixed the displayed count. I confirmed the seat count decreased.

### 17. Run the final tests

**What I asked:**  
I shared the `npm test` output after the browser changes.

**What came out:**  
The full test suite passed: 48 tests, 0 failures.

**What went wrong:**  
Nothing went wrong in the final test run.


### Build 7 follow-up: API route and duplicate tier errors


Build 7 AI log notes
**What I asked:**  
I asked the AI to add signup and login with hashed passwords, expiring HS256 bearer tokens, attendee/organizer/staff roles, server-side authorization and ownership checks, and a connected frontend for login, tickets, and organizer event management. I also asked for tests covering signup, login, invalid and expired tokens, wrong roles, and booking privacy.

**What came out:** 
The app gained authentication services and routes, password hashing, token handling, role and ownership guards, and frontend pages connected to the API. I tested organizer event creation, tier creation, publishing, attendee booking, declined and successful payments, and the attendee’s ticket list. The booking was confirmed, and the tier showed 18 seats remaining.

The single-event API route was corrected, duplicate tier names now return HTTP 409 with INVALID_STATE, and npm test passed all 48 tests.

**What went wrong and how it was corrected**
- The GET /api/events/:id route was accidentally placed inside the GET /api/events handler. The API returned “API route not found.” I moved the route registration outside that handler; the request then returned HTTP 200 with the event and tier details.
- Adding a second General tier hit SQLite’s unique constraint and returned an internal error. I added a duplicate-name check in the event service and verified that the API now returns HTTP 409 with INVALID_STATE.
- In Git Bash, EVENT_ID was empty, so the tier request URL did not match a route. I set the event ID again.
- An expired organizer token caused an UNAUTHENTICATED response. I logged in again to get a fresh token.
- A test was added for attempting to create a duplicate tier. The full suite passed: 48 passed, 0 failed.

## Build 8: refunds, waitlist, and expiry

**What I asked:**
I asked for a controllable clock, a refund policy with exact time boundaries, safe paid-booking cancellation, FIFO waitlist offers that hold seats and pass them on at expiry, a maintenance job for unpaid booking holds, connected API and website flows, and tests for the required edge cases.

**What came out:**
The project now has a clock abstraction, the refund policy, refund and cancellation handling, SQLite and memory repository operations for one-time status changes, waitlist and seat services, a maintenance job started by the server, waitlist and cancellation API routes, and attendee UI for quotes, cancelling, joining a waitlist, and accepting timed offers. The API examples now document the new routes and timing settings.

**What went wrong and how it was corrected:**
- Review showed the paid cancellation path could release inventory before confirming the mock refund succeeded. The flow now requests the idempotent refund first, then uses a compare-and-set cancellation update that releases the seats in the same SQLite transaction. A repeated or concurrent cancellation cannot release them again.
- An earlier Build 7 ownership test expected `FORBIDDEN` when another attendee attempted payment, but the shared owner lookup returned `NOT_FOUND`. The payment path now preserves Build 7's expected `FORBIDDEN` response; the full prior suite passes.
- I added tests for the four requested refund boundaries, started events, concurrent repeated cancellation, FIFO offer order, seat holding, offer expiry and handoff, expired pending payment rejection, and ensuring paid bookings are not expired. A refund-failure test also confirms the paid state and seat reservation remain intact when the gateway rejects a refund.

**Verification:**
`npm test` passed: 58 tests, 0 failures.

**Debugging exercise:**
The instructor had no exercise file, so I created `docs/debugging-exercise.md` as a self-contained Build 8 exercise about concurrent cancellation. Its write-up explains how ignoring the SQLite affected-row count can release seats twice, and records the CAS fix and test evidence.
**Logout control follow-up:**
The attendee reported no logout button while using the event pages. Logout existed only on My Tickets and Organizer. I added a session-aware logout button to the header across the app; it clears the token and user data, then opens the login page. The button stays hidden when no session is active.

**Waitlist countdown correction:**
The attendee reported that no countdown was visible on a waitlist offer. The timer node had been passed as a fourth argument to the DOM helper, which accepts only three arguments, so it was never attached to the page. I changed the call to pass the label and timer in the helper's children array. The timer update logic now has a visible node to update.

**Waitlist booking payment follow-up:**
The attendee reported that accepting a waitlist offer created a pending booking but did not provide a payment page or action. The booking appears in My Tickets, so I added a labeled mock payment selector and Pay now button to pending booking cards. A declined choice displays the retry message and keeps the payment action available; a successful choice confirms the booking and refreshes the ticket list.

## Build 9: QR tickets, staff check-in, and security

**What I asked:**
I asked for signed ticket codes containing only a booking reference and issue time, QR codes for paid bookings, staff-only check-in with duplicate and simultaneous-scan protection, security headers, IP rate limits, CI, a security checklist, environment-secret examples, and tests for forged codes, cancelled bookings, wrong roles, duplicate scans, and concurrent scans.

**What came out:**
The app now issues a separate HMAC-SHA256 ticket code for each paid booking, renders that code as a QR on My Tickets, and provides staff a paste-or-camera check-in page. SQLite changes a paid booking to checked in with one conditional UPDATE. It records the first-use time, rejects invalid and wrong-event codes, and refuses cancelled/refunded bookings. Security headers, per-IP login/check-in limits, a Node 22 CI workflow, `.env.example`, and a security checklist were added.

**What went wrong and how it was corrected:**
- The requested vendored `public/js/qr.js` encoder was missing from the checkout. I added a self-contained, no-dependency QR encoder at that path and kept its page-facing use behind `toCanvas`; it supports byte-mode QR Version 5-L, which is sufficient for the current signed ticket code format.
- The first implementation pass did not yet include the new Build 9 checks. I added service/API tests for edited codes, duplicate scans with the original time, cancelled and refunded bookings, wrong roles, wrong-event scans, and simultaneous scans, plus token, QR rendering, headers, and rate-limit tests.

**Verification:**
`npm test` passed after implementation: 71 tests, 0 failures. The complete suite covers the required cases and the extra different-event and QR-rendering checks.

**Review note:**
The encoder caps byte payloads at 106 bytes (Version 5-L). Current booking references and ticket-token payloads fit that limit. The scanner uses the browser's `BarcodeDetector` where available and always offers paste as a fallback.
