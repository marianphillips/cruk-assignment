import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { DynamoDBStack } from '../lib/stacks/dynamodb-stack';
import { RecruitmentNodejsTestStack } from '../lib/stacks/recruitment-nodejs-test-stack';

describe('Infrastructure', () => {
  const app = new App();
  const dynamoStack = new DynamoDBStack(app, 'TestDynamoDBStack');
  const stack = new RecruitmentNodejsTestStack(app, 'TestStack', { table: dynamoStack.table });
  const template = Template.fromStack(stack);

  test('should create the donations table keyed by userId', () => {
    Template.fromStack(dynamoStack).hasResourceProperties('AWS::DynamoDB::GlobalTable', {
      KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
    });
  });

  test('should create the thank you topic', () => {
    template.resourceCountIs('AWS::SNS::Topic', 1);
  });

  test('should expose POST /donation', () => {
    template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'donation' });
    template.hasResourceProperties('AWS::ApiGateway::Method', { HttpMethod: 'POST' });
  });
});
