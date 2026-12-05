# Post-submission development

This record follows the April final submission on [main](https://github.com/Nakib16K/fyp-nhanes-t2d/tree/aa77d31d105ee394ed5bed551edd732977db788c). The source commit is dated 8 April 2026 and the dissertation is dated 9 April. The later results are described by date and run in the [dissertation notes](DISSERTATION_NOTES.md).

## Research and application changes

- Thresholds now come from validation data and are held fixed during test evaluation. The API uses the individual model's threshold and loads models, metrics and reports from the same verified run.
- Cleaning now uses the response codes for each NHANES variable. It keeps valid ethnicity code 7. The application dropped the alcohol input because the examined fitted preprocessors had already excluded it.
- April's form listed logistic regression in the explanation menu, and the API rejected that option. The API now uses a verified training reference to explain the first uncalibrated estimator. It treats Refused and Don't know for education as missing values. See [local explanations](LOCAL_EXPLANATIONS.md).
- A new request clears the previous result. Explanation failures have their own message and older responses cannot overwrite the latest preset request. The display labels the source and scale of the explanation and aligns feature rows across preset cards.
- Required downloads stop the research run on errors or empty files. Successful downloads move into place only after they are complete. The notebook retains its seven code cells and four original plots, with two local paths removed from saved console output.

## Packaging and deployment problems

| What happened | What changed |
|---|---|
| The container needed directories that the code normally created at startup. | The build now creates those directories so Lambda can start with a read-only root filesystem and an unprivileged user. |
| ECR rejected the repository policy after generic IAM validation reported no findings. | The policy was revised for ECR. The next policy attachment and image upload succeeded. The original error left the failing field unclear. |
| Docker registry login failed with its output suppressed. | The next login used isolated temporary credentials and saved diagnostics with sensitive fields removed. Login and upload succeeded. The cause of the first failure remains unknown. |
| A temporary AWS sign-in expired. | The existing sign-in was refreshed. |
| The first uploaded image had 16 findings across eight CVEs. | Ten system packages were patched. The application, Python versions and models stayed the same. The rechecked outputs matched and the later scan passed for that image. |
| The 30-second Lambda trial stopped on the first request. | The later trial gave Lambda 120 seconds, increased the client wait and saved logs before cleanup. It passed 28 cases and verified removal of all four temporary resources. Its first health request took about 86 seconds. |
| A later image scan reported 11 findings across nine CVEs. | Updating rpm, rpm-libs and sqlite-libs preserved 37 packaged files, 19 frozen research files and 48 Python distributions. The updated image passed 28 local handler cases, and its 14 November scan returned zero findings. |
| The CloudFront viewer returned 503 instead of a credential challenge. The result reader also expected the wrong response format. | The reader was fixed, and the viewer now uses a numeric expiry timestamp that the edge runtime can read. Ten hosted diagnostic cases passed. The temporary diagnostic function and the failed attempt's 15 tracked resources were deleted and checked for absence. |
| An AWS CLI wrapper sent generic JSON arguments to commands that required their own options. | The wrapper now passes each command's options directly and checks registry login before cloud changes. The failed attempt rolled back before application testing. |
| An access check expected 401 from an unsigned Lambda URL. | The Lambda URL correctly returned 403. The check now records the expected result for each origin and saves the actual response before checking it. The failed attempt rolled back before sending application requests. The next attempt reused the uploaded image and passed. |

## Validation by release

| Date and scope | Result |
|---|---|
| 12 November private Lambda trial | 28 synthetic cases passed. The runner saved 89 log events and verified cleanup. |
| 14 November protected browser demo | 28 HTTPS reference cases and 11 browser requests passed. This release's test expected the local logistic regression endpoint to reject the request. First health took about 91 seconds. |
| 18 November corrected browser demo | 11 browser requests and 23 HTTPS cases passed, including logistic regression explanations and both education nonresponse choices. The release reused the same-image scan and six earlier viewer tests after checking their inputs. |
| 20 November local tests | 263 Python tests and 53 frontend tests passed. One Windows symlink test was skipped. The earlier frontend checks also passed type checking, lint and build. |

The 18 November deployment updated the image, frontend assets and shutdown settings. The new cutoff replaced the earlier 20 November date after the application checks passed and the watchdog ran on its new schedule. See [hosting operations](HOSTING_OPERATIONS.md) for the cutoff and startup measurements.

The earlier 48 local API and 48 native adapter cases exercised the same frozen model run. The maintained source adds test coverage for threshold ties, request size limits, production configuration and the interface's disclosures. Local, container and hosted results cover different parts of the system. The November model run was kept through the deployment and explanation work.
