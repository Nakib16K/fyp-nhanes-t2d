# Application architecture

The dissertation and April 2026 source describe a local React and FastAPI application. The November 2026 AWS deployment kept those two application layers and changed how the dashboard is served, how requests reach the API and how the API loads a run.

## April 2026 submission

Section 4.2 and Figure 4.1 of the dissertation describe three layers. The data layer downloads, cleans and joins NHANES files. The machine learning layer trains and evaluates the four models and writes the results to disk. The presentation layer uses FastAPI to serve predictions and analysis to a React dashboard. The diagram below summarises that design and the local request path in [the April 2026 source](https://github.com/Nakib16K/fyp-nhanes-t2d/tree/aa77d31d105ee394ed5bed551edd732977db788c).

```mermaid
flowchart LR
    CDC["CDC NHANES files"] --> Data["Download and prepare data"]
    Data --> Train["Train and evaluate four models"]
    Train --> Models["Local model files"]
    Train --> Reports["Local metrics and SHAP reports"]
    Models --> API["FastAPI on port 8000"]
    Reports --> API
    Browser["React dashboard on port 5173"] <-->|Local HTTP| API
```

The original API loaded shared model files and selected a report folder separately. The dashboard already had Model Comparison and Exploratory views. Training ran separately from browser requests.

## From local use to the hosted demo

| Area | April 2026 submission | November 2026 release |
|---|---|---|
| Dashboard | React served locally by Vite | Compiled React files in private S3, served through CloudFront |
| API | Browser calls the local FastAPI server | CloudFront forwards API requests to a Lambda Function URL. Mangum passes events to FastAPI |
| Models and reports | Shared model directory and a separately selected report folder | One verified run supplies models, reports and thresholds. Two additional files supply the reference for local logistic regression explanations |
| Access | Local development setup | One HTTPS entry point, a shared demo credential and AWS-signed requests to both origins |
| Operations | Developer starts and stops the local servers | Scheduled eligibility checks, an independent API stop and removal of the demo resources |

A temporary private Lambda trial came first. It tested the container through authenticated Lambda invocation and removed all four trial resource types afterwards. The browser deployment added CloudFront and private S3. The 18 November 2026 release updated the Lambda image, frontend assets and shutdown controls within that existing layout. See the [development history](POST_SUBMISSION_DEVELOPMENT.md).

The demo used on-demand Lambda so the same FastAPI app and models could serve occasional visits without a dedicated server. CloudFront serves the dashboard and API at one HTTPS address and keeps both origins private. The demo has a fixed Free Plan window, a shared credential and capacity for one API request at a time. The first request after an idle period can take longer. See the [measured startup times](#startup-and-capacity).

## Hosted request path

```mermaid
flowchart LR
    Browser["Browser"] -->|HTTPS| Edge["CloudFront access and expiry check"]
    Edge -->|Signed asset requests| Assets["Private S3 React files"]
    Edge -->|Signed health and API requests| URL["Lambda Function URL with AWS IAM"]
    URL --> App["FastAPI through Mangum"]
    ECR["Private ECR image"] -. Lambda loads image .-> App
    App --> Run["Verified model run and explanation reference"]
```

The CloudFront viewer function checks the demo credential and expiry for every request. It then removes the viewer's Authorization header. CloudFront uses origin access control to sign requests to S3 and Lambda. The Function URL requires AWS IAM authentication. Its policy grants access to the demo distribution. For POST and PUT, the browser hashes the exact request body for CloudFront to sign. See [AWS's Lambda origin guidance](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html).

| Component | Configuration verified on 18 November 2026 |
|---|---|
| CloudFront | HTTPS. The default route serves `site/` from S3. `/health` and `/api/*` go to Lambda. Caching is disabled, with zero configured error-cache TTLs. API forwarding excludes the viewer's Host header. |
| S3 and ECR | S3 blocks public access and allows the selected distribution to read its asset prefix. Private ECR holds the recorded image. |
| API Lambda | x86-64 container in `eu-north-1`, 2,048 MiB, 120-second timeout and reserved concurrency of one. The application role writes only to its own log group. |
| Watchdog and Scheduler | A separate Lambda reads plan and credit status and can stop and remove the project's resources. Scheduler can call it and independently set API concurrency to zero. |
| CloudWatch | API and watchdog logs have seven-day retention. CloudFront access logging was disabled in this configuration. |

## Input handling

Use synthetic examples. The browser sends form values to the API for predictions and explanations. The application avoids storing those values or writing them to its logs and asks browsers and proxies not to cache the responses. Browsers, proxies and hosting services can still keep their own records or temporary copies. Viewers share a demo credential, so the application cannot identify an individual viewer by that credential.

## Shutdown path

```mermaid
flowchart TD
    Timer["Five-minute schedule"] --> Guard["Check plan, remaining credits and hosting expiry"]
    Guard -->|Eligible| Log["Log successful check"]
    Guard -->|Stop condition| Stop["Record stop and close access"]
    Cutoff["Scheduled shutdown"] --> Stop
    Backup["Independent API stop"] --> Zero["Set API concurrency to zero"]
    Stop --> Zero
    Stop --> URL["Remove Function URL"]
    Stop --> Edge["Disable CloudFront"]
    Edge --> Wait["Wait for disablement to deploy"]
    Wait --> Remove["Delete verified project resources"]
    Remove --> Verify["Verify absence and remove unused watchdog role"]
```

Once the watchdog records a stop, later healthy billing readings cannot reopen the demo. The viewer expiry and independent API stop provide separate controls.

## Startup and capacity

On 18 November 2026 the first health request after the update took 103.5 seconds. The dashboard was ready after 104.2 seconds. A later health request took 117 milliseconds. Separate health checks returned all four models in 17.3 seconds on 18 November 2026 and 25.2 seconds on 20 November 2026. The browser shows a connecting message during startup. With concurrency set to one, an overlapping API request can be throttled.

For the 103.5-second request, Lambda logged a ten-second initialisation timeout before the invocation succeeded. Lambda can retry initialisation within the function timeout. The application verifies the run and loads four models before reporting healthy. The logs do not give separate times for imports and model loading. [AWS Lambda lifecycle](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtime-environment.html)

On 20 November 2026, three pairs of direct Lambda requests compared the hosted image with a candidate that deferred loading SHAP until an explanation was requested. Median first-request time fell from 16.8 to 10.6 seconds and all 18 synthetic requests passed. The candidate's slowest start took 64.3 seconds, including an initialisation retry. The demo kept the existing image. These direct Lambda measurements exclude the browser and CloudFront.

## Hosting limits

The 18 November 2026 configuration set the latest shutdown to **8 May 2027 at 00:00 UK time (7 May 2027 at 23:00 UTC)**. Every five minutes the watchdog checks for an active AWS Free Plan, more than USD 20 in eligible credits and at least 24 hours before the plan expires. The watchdog can close the demo early if a check fails, financial data is missing, the owner requests shutdown or another safety condition is triggered. Hosting depends on eligible credits, with USD 0 owner spend and no paid upgrade or automatic renewal. [AWS Free Plan terms](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html)

## Check or update a release

1. Confirm the account, region, image digest and frontend asset hashes against the accepted [release record](HOSTED_RELEASE_PROVENANCE.json). Check the API state, concurrency, IAM-only Function URL and deployed CloudFront configuration. Check that unauthenticated requests to the viewer and unsigned requests to the origins receive the expected denials.
2. Look for a recent watchdog event with `FREE_PLAN_CHECK_PASSED` and `hosting_active: true` for the expected expiry. Verify that the viewer, watchdog and both shutdown schedules agree. Investigate missing or failed checks and save relevant logs before they expire.
3. Before an update, record the release to restore, confirm Free Plan eligibility and keep an earlier API stop in place. Check the completed scan for the exact image. Set API concurrency to zero and let active requests finish. Use the current Lambda revision ID when updating the function and the saved S3 ETag when replacing the HTML. Reuse an existing JavaScript asset key only if its ownership and hash match.
4. Restore the allowed concurrency of one for testing. Run the agreed browser and reference cases once, without prewarming or automatic retries. Record uncertain outcomes. If a required check fails, close the API and save diagnostics. Verify ownership and restore the accepted application, access settings and shutdown controls before reopening.
5. After acceptance, verify the published viewer and a fresh scheduled watchdog event. Update the independent API stop last. See the [dated validation results](POST_SUBMISSION_DEVELOPMENT.md#validation-by-release).

## Verify final shutdown

The watchdog closes the API, removes the Function URL and disables CloudFront. A result of `WAITING_FOR_DISABLED_DISTRIBUTION` means cleanup is waiting for the change to propagate. Once CloudFront confirms the distribution is disabled, check ownership against the release inventory before removing the distribution, origin controls, viewer function, Lambda resources, ECR images and repository, S3 objects and bucket, logs and schedules. Stop if the inventory or ownership differs.

After removing its function and logs, the watchdog can report `APP_CLEANUP_ACKNOWLEDGED_GUARD_ROLE_REMAINS`. The owner checks that the other resources are gone and that the remaining role is unused, removes the role and checks the full inventory again. A closed website alone does not confirm cleanup.
