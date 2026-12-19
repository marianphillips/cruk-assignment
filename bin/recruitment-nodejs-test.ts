#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { RecruitmentNodejsTestStack } from '../lib/stacks/recruitment-nodejs-test-stack';
import { DynamoDBStack } from '../lib/stacks/dynamodb-stack';

const app = new cdk.App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION };

const { table } = new DynamoDBStack(app, 'DonationsDynamoDBStack', { env });

new RecruitmentNodejsTestStack(app, 'RecruitmentNodejsTestStack', { env, table });
