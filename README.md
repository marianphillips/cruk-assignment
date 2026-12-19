# CRUK Donations Service

A serverless Node.js/TypeScript service on AWS that counts how many donations a user has made and publishes a thank you message once they have made 2 or more donations.

## How it works

```mermaid
flowchart LR
    Client -->|"POST /donation { userId }"| APIGW[API Gateway]
    APIGW --> Lambda[Donation Lambda]
    Lambda -->|"ADD donationCount 1"| DynamoDB[(DynamoDB<br/>Donations table)]
    DynamoDB -->|new count| Lambda
    Lambda -->|"count >= 2"| SNS[SNS<br/>Thank you topic]
```

A client sends `POST /donation` with a `userId`, and the Lambda atomically increments that user's `donationCount` in DynamoDB, creating the user if they don't exist yet. When the count is 2 or more, the Lambda publishes a thank you message to an SNS topic, and the response returns the user's donation count with a thank you message.

Logs are written to CloudWatch as structured JSON.

The infrastructure is defined with the AWS CDK in two stacks:

- `DonationsDynamoDBStack`: the DynamoDB table (partition key `userId`, on-demand billing)
- `RecruitmentNodejsTestStack`: API Gateway, the Lambda (Node.js 24) and the SNS topic

## Prerequisites

- Node.js 24 (`nvm use` reads `.nvmrc`)
- AWS CLI with credentials configured, for deployment only

## Setup

```bash
npm install
```

## Test

```bash
npm test
```

The handler tests mock DynamoDB and SNS, so they don't need an AWS account.

## Deploy

```bash
aws login                # or aws sso login / aws configure
npx cdk bootstrap        # once per AWS account and region
npx cdk synth            # optional: build the CloudFormation templates locally
npx cdk deploy --all
```

The API URL is printed as a stack output when the deploy finishes.

To receive the thank you messages, subscribe an email address to the SNS topic in the AWS console and confirm the subscription email.

To remove everything:

```bash
npx cdk destroy --all
```

## Potential improvements

- **Avoid counting duplicates:** a retried request is counted twice. Accept a `donationId` and use a conditional write so duplicates are ignored.
- **Decouple notifications:** if SNS fails after DynamoDB succeeds, the donation is counted but the request returns `500`. Publishing from a DynamoDB Stream would separate the two and give automatic retries.
- **Delivering the message to the user:** SNS topics broadcast to every subscriber. A downstream service would subscribe to the topic, look up the user's contact details and send the message to them, for example by email via SES.
