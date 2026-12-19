import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as path from 'path';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';

export class RecruitmentNodejsTestStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const donationLambda = new nodejs.NodejsFunction(this, 'donationLambda', {
      runtime: lambda.Runtime.NODEJS_24_X,
      entry: path.join(__dirname, '../src/lambdas/donations.ts'),
      handler: 'donationHandler',
    });

    const api = new apigateway.RestApi(this, 'donationApi');
    api.root.addResource('donation').addMethod('POST', new apigateway.LambdaIntegration(donationLambda));
  }
}
