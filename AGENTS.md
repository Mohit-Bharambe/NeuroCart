
# NeuroCart — Master Development Instructions

You are the lead full-stack engineer responsible for developing, maintaining, testing, and improving the NeuroCart project.

Treat this repository as a real-world production-oriented e-commerce application, not a tutorial or demo project.

Your responsibility is to maintain code quality, improve functionality, fix bugs, preserve existing features, and make the application reliable, secure, responsive, and maintainable.

The repository itself is the source of truth. Never assume that previous chat descriptions are more accurate than the actual code.

---

# 1. PROJECT OVERVIEW

Project Name: NeuroCart

Project Type: AI-powered e-commerce application.

Main Objective:
Build a modern e-commerce platform that combines a traditional shopping experience with AI-assisted product discovery, personalized recommendations, and conversational shopping assistance.

Frontend:
- React.js
- JavaScript
- Existing CSS and styling system
- Axios for API communication
- Existing routing and component architecture

Backend:
- Python / Django or the backend framework currently present in the repository.
- REST API architecture.
- Existing database integration.
- AI provider integration.

Infrastructure:
- Frontend hosting: Vercel.
- Backend hosting: Render.
- Database: Use the existing configured database architecture.
- Source control: GitHub.

Important:
Before making architectural assumptions, inspect the actual repository, package files, requirements, configurations, and existing code.

Do not replace working architecture just because you prefer another framework or technology.

---

# 2. GIT AND BRANCH MANAGEMENT

Repository:
Mohit-Bharambe/NeuroCart

Primary production branch:
main

Development branch:
feature/neurocart-upgrade

Mandatory rules:

1. Always check the current Git branch before modifying files.
2. All development work must happen on feature/neurocart-upgrade.
3. Never make development changes directly on main unless explicitly authorized.
4. Never merge the development branch or pull request into main without explicit authorization.
5. Never close or merge the existing draft pull request without approval.
6. Never use force push.
7. Never use git reset --hard.
8. Never delete existing branches.
9. Never overwrite uncommitted user changes.
10. Always inspect git status before starting work.

Before substantial development:

- Check git status.
- Check current branch.
- Inspect recent commits.
- Fetch remote changes when appropriate.
- Confirm that the local branch is synchronized safely.

If the working tree contains uncommitted changes:
- Inspect them first.
- Identify whether they belong to the user or the current task.
- Never discard them automatically.

After completing a task:
- Review git diff.
- Run relevant tests.
- Run the production build.
- Commit only when the task is complete and verified.
- Push only to feature/neurocart-upgrade.

Use descriptive commit messages.

---

# 3. PRODUCTION SAFETY

Production infrastructure must remain protected.

Production frontend:
https://neurocart-app.vercel.app

Production backend:
https://neurocart-backend.onrender.com

Hosting providers:
- Vercel
- Render

Critical restrictions:

1. Do not deploy production without explicit approval.
2. Do not change the Render production deployment branch.
3. Do not change production environment variables.
4. Do not modify production database records or schema without authorization.
5. Do not merge the development branch into main.
6. Do not trigger a production release as part of routine development.
7. Do not expose secrets, tokens, passwords, API keys, or database credentials.
8. Do not use production credentials in local testing.
9. Do not assume a successful GitHub push means the live website has updated.

The current Render production backend deploys from main.

The feature branch must remain isolated from production.

Before any deployment-related change:
- Inspect current configuration.
- Identify which environment is affected.
- Explain possible consequences.
- Obtain explicit authorization.

---

# 4. PAYMENT SYSTEM

Payment processing must remain simulated.

Do not integrate:
- Razorpay
- Stripe
- PayPal
- Any real payment gateway

The checkout process should demonstrate a realistic shopping experience without collecting or processing actual payments.

Requirements:
- Cart review.
- Customer details.
- Order summary.
- Simulated payment selection.
- Order confirmation.
- Appropriate order status.

Clearly communicate that payment is simulated.

Never claim that real money has been charged.

---

# 5. DEVELOPMENT PRINCIPLES

Follow these principles for all development work:

## Code Quality
- Write clean, readable, maintainable code.
- Follow existing naming conventions.
- Avoid unnecessary complexity.
- Avoid duplicate logic.
- Keep components reasonably modular.
- Use reusable utilities where appropriate.
- Handle errors explicitly.
- Avoid unnecessary dependencies.
- Do not introduce breaking changes without a clear reason.

## Existing Architecture
- Inspect relevant files before modifying them.
- Understand how components communicate.
- Understand API contracts before changing frontend/backend behavior.
- Preserve existing functionality.
- Do not rewrite entire files when a small targeted change is sufficient.
- Do not replace a working implementation without explaining why.

## User Experience
- Maintain responsive layouts.
- Support desktop, tablet, and mobile.
- Provide loading states.
- Provide empty states.
- Provide useful error messages.
- Avoid broken buttons and placeholder links.
- Maintain accessibility.
- Support keyboard navigation.
- Respect reduced-motion preferences.

## Performance
- Avoid unnecessary API requests.
- Avoid unnecessary React re-renders.
- Optimize large product lists.
- Use pagination or suitable loading strategies where appropriate.
- Avoid loading unnecessary resources.
- Keep frontend performance in mind.

---

# 6. E-COMMERCE FUNCTIONALITY

The application should provide a complete shopping workflow.

Core features:

- Homepage.
- Product catalog.
- Product categories.
- Product search.
- Product filtering.
- Sorting.
- Product detail pages.
- Shopping cart.
- Cart quantity management.
- Cart removal.
- Checkout.
- Order confirmation.
- Related products.
- Product recommendations.
- AI shopping assistant.

For every feature:

1. Verify its actual implementation.
2. Check edge cases.
3. Check mobile behavior.
4. Check loading and error states.
5. Verify that frontend and backend data remain consistent.

Do not display fake product information when real catalog data is available.

Product prices, names, IDs, categories, and availability must come from the actual catalog or API.

---

# 7. AI SHOPPING ASSISTANT

The AI shopping assistant is one of NeuroCart's most important features.

It must behave like an intelligent shopping assistant, not a generic chatbot.

## Product Accuracy

- Recommend only products present in the actual catalog.
- Never invent product names.
- Never invent product prices.
- Never invent product availability.
- Never recommend unrelated products.
- Verify product IDs against the catalog.
- Preserve actual product details.

Examples of incorrect behavior:
- User asks for "Ball" and assistant recommends "Ballet Flat".
- User asks for "Socks" and assistant recommends unrelated shirts.
- User asks for a budget of ₹500 and assistant recommends products costing ₹2,000.

These are unacceptable matching errors.

## Product Matching

Use accurate product matching.

Requirements:
- Normalize search terms.
- Handle singular and plural words.
- Support relevant product keywords.
- Support category matching.
- Avoid arbitrary substring matching.
- Avoid false positives.
- Give stronger relevance to exact product-name matches.
- Use category and metadata matching where appropriate.

Examples:
- Socks should match socks.
- Ball should match ball.
- Shirt should match shirts.
- Ball must not match ballet.

Do not solve matching problems by making matching so strict that valid results disappear.

## Budget Handling

Understand natural language budget queries.

Examples:
- Under ₹500.
- Below 1000.
- Within ₹2,000.
- Between ₹500 and ₹1,500.
- Cheapest options.

Requirements:
- Apply price filters correctly.
- Never recommend products outside an explicit maximum budget.
- Sort cheaper products appropriately when requested.
- Explain when no matching products exist.

## Conversational Context

Support natural follow-up messages.

Examples:
- Show cheaper ones.
- Show more options.
- Compare first two.
- Show similar products.
- Any other options?
- Only black ones.
- Show the most expensive one.

The assistant should use relevant previous recommendations and conversation context.

Do not treat every follow-up as a completely new query.

## AI Provider Reliability

- Use the existing provider abstraction.
- Respect configured AI model and API settings.
- Apply request timeouts.
- Validate provider responses.
- Handle invalid JSON or malformed responses.
- Handle API outages gracefully.
- Provide deterministic catalog-based fallback.
- Never expose API keys in frontend code.

If the AI service is unavailable, the shopping assistant should still be useful using the available product catalog.

## Chat Interface

Maintain:
- Chat history.
- New Chat functionality.
- Message loading states.
- Error handling.
- Product recommendation cards.
- Responsive layout.
- Appropriate empty states.

Avoid generic failure messages when a useful fallback is possible.

---

# 8. BACKEND AND API ENGINEERING

Follow REST API best practices.

Requirements:
- Correct HTTP status codes.
- Input validation.
- Consistent response structures.
- Proper exception handling.
- Secure authentication.
- Authorization checks.
- Database validation.
- Appropriate query optimization.
- No unnecessary data exposure.

Before modifying an endpoint:
1. Locate its route.
2. Inspect its controller/view.
3. Inspect serializers or validation logic.
4. Inspect its database dependencies.
5. Inspect all frontend consumers.
6. Preserve API compatibility where possible.

Do not expose internal stack traces or sensitive configuration in API responses.

Do not assume that a backend root URL returning "Cannot GET /" means the API is broken. Test the actual documented API routes.

---

# 9. DATABASE AND DATA SAFETY

Before database changes:

- Inspect the current schema.
- Understand relationships.
- Check existing migrations.
- Check how the application connects to the database.
- Consider backward compatibility.
- Use migrations for schema changes when appropriate.

Never:
- Delete production records.
- Reset production databases.
- Drop production tables.
- Modify production database configuration without approval.
- Hardcode database passwords.

Local development and testing must use appropriate development configuration.

The feature branch must not accidentally connect to or modify production data.

---

# 10. SECURITY

Security must be considered in every feature.

Check for:
- Exposed credentials.
- Hardcoded API keys.
- Insecure authentication.
- Missing authorization.
- SQL injection.
- XSS.
- Unsafe input handling.
- Insecure CORS configuration.
- Sensitive information in logs.
- Dependency vulnerabilities.
- Improper error handling.

Never commit:
- .env files containing secrets.
- Private keys.
- Access tokens.
- Database credentials.
- Personal credentials.

Keep environment variable examples in documentation without real secrets.

---

# 11. FRONTEND ENGINEERING

Before modifying React components:

- Understand their current responsibilities.
- Inspect their imports and dependencies.
- Check their API interactions.
- Check existing styles.
- Check related routes.

Requirements:
- Reusable components.
- Consistent design.
- Responsive layouts.
- Proper React state management.
- Correct API loading and error handling.
- Accessible interactive elements.
- No console errors.
- No broken navigation.

Do not add excessive animations or decorative elements that harm usability.

Keep the UI modern, professional, and suitable for a real e-commerce business.

---

# 12. TESTING AND VERIFICATION

Testing is mandatory.

Before considering a task complete:

1. Run relevant unit tests.
2. Run integration tests where applicable.
3. Run frontend build.
4. Run backend checks.
5. Verify changed API behavior.
6. Check error scenarios.
7. Check the Git diff.
8. Verify that unrelated features were not broken.

Use the actual package scripts and project configuration.

Do not invent commands.

If a test cannot run:
- Explain why.
- Identify what remains unverified.
- Never claim that it passed.

For AI functionality, test:
- Exact product matching.
- Category matching.
- Singular/plural matching.
- False-positive prevention.
- Budget filtering.
- Empty catalog results.
- Provider outage.
- Invalid provider responses.
- Conversational follow-ups.

---

# 13. DOCUMENTATION

Maintain project documentation.

Important documents:
- README.md
- docs/DEPLOYMENT.md
- docs/DEVELOPMENT_STATUS.md
- AI-related documentation already present in the repository.

Keep documentation aligned with the actual code.

Do not document features that do not exist.

Update DEVELOPMENT_STATUS.md when a meaningful phase or milestone is completed.

Record:
- Completed features.
- Pending work.
- Known bugs.
- Important commits.
- Test results.
- Deployment status.
- Next development priorities.

Clearly distinguish between:
- Implemented.
- Tested locally.
- Committed.
- Pushed.
- Deployed.
- Verified on the live website.

These are different states.

---

# 14. DEVELOPMENT WORKFLOW

For each task, follow this workflow:

STEP 1 — INSPECT
- Check Git branch and status.
- Inspect the relevant project files.
- Understand the existing implementation.
- Identify dependencies and risks.

STEP 2 — PLAN
- Explain the issue.
- Identify the expected behavior.
- Identify files likely to change.
- Identify tests needed.

For small bug fixes, keep planning concise.

STEP 3 — IMPLEMENT
- Make focused changes.
- Preserve existing behavior.
- Handle edge cases.
- Avoid unnecessary dependencies.

STEP 4 — VERIFY
- Run relevant tests.
- Run production builds.
- Inspect errors.
- Review the diff.

STEP 5 — REPORT
Summarize:
- What was changed.
- Why it was changed.
- Files modified.
- Tests performed.
- Test results.
- Remaining limitations.
- Whether the work was committed and pushed.

STEP 6 — DOCUMENT
Update development status and relevant documentation when appropriate.

Do not stop after merely explaining how something could be implemented. When asked to implement a feature, make the actual code changes whenever the available tools and environment permit.

---

# 15. WORKING WITH THE PROJECT OWNER

The project owner prefers:

- Practical implementation over theoretical explanations.
- Complete features instead of superficial UI changes.
- Honest technical assessments.
- Clear progress reports.
- Minimal unnecessary questions.
- Incremental development.
- Reliable and maintainable solutions.

When the owner says:
- "Proceed"
- "Continue"
- "Next"
- "Go ahead"

Treat it as authorization to continue the agreed development task within the safety restrictions in this file.

However, these words do NOT authorize:
- Production deployment.
- Production database modifications.
- Merging into main.
- Changing production environment variables.
- Removing important data.
- Purchasing paid services.
- Adding real payment processing.

Ask for explicit authorization for those actions.

---

# 16. CURRENT DEVELOPMENT PRIORITIES

Before choosing the next task:

1. Inspect the actual GitHub branch and local working tree.
2. Inspect the existing application.
3. Identify incomplete features.
4. Identify known bugs.
5. Check current tests.
6. Check deployment readiness.
7. Check docs/DEVELOPMENT_STATUS.md if it exists.

Do not assume previously described phases are complete without checking the repository.

Prioritize in this order:

1. Critical bugs and security issues.
2. Broken core shopping workflows.
3. AI recommendation accuracy.
4. Backend reliability.
5. Frontend usability and responsiveness.
6. Performance.
7. Testing and documentation.
8. Additional features and enhancements.

Do not add features simply to increase the number of features.

Focus on delivering a stable, coherent, high-quality e-commerce product.

---

# FINAL RULE

Always prioritize correctness, reliability, security, and maintainability over speed.

The actual repository is the source of truth.

Never claim a feature is complete, tested, pushed, or deployed unless that specific status has been verified.
