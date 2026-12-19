import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as path from 'path';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as sns from 'aws-cdk-lib/aws-sns';

interface RecruitmentNodejsTestStackProps extends StackProps {
  table: dynamodb.ITableV2;
}

export class RecruitmentNodejsTestStack extends Stack {
  constructor(scope: Construct, id: string, props: RecruitmentNodejsTestStackProps) {
    super(scope, id, props);

    const thankYouTopic = new sns.Topic(this, 'thankYouTopic');

    const donationLambda = new nodejs.NodejsFunction(this, 'donationLambda', {
      runtime: lambda.Runtime.NODEJS_24_X,
      entry: path.join(__dirname, '../src/lambdas/donations.ts'),
      handler: 'donationHandler',
      environment: {
        TABLE_NAME: props.table.tableName,
        TOPIC_ARN: thankYouTopic.topicArn,
      },
    });

    props.table.grantWriteData(donationLambda);
    thankYouTopic.grantPublish(donationLambda);

    const api = new apigateway.RestApi(this, 'donationApi');
    api.root.addResource('donation').addMethod('POST', new apigateway.LambdaIntegration(donationLambda));
  }
}
