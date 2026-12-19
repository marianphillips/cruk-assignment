import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { DynamoDBStack } from '../lib/stacks/dynamodb-stack';
import { RecruitmentNodejsTestStack } from '../lib/stacks/recruitment-nodejs-test-stack';

describe('RecruitmentNodejsTestStack', () => {
  test('creates the donation lambda', () => {
    const app = new App();
    const { table } = new DynamoDBStack(app, 'TestDynamoDBStack');
    const stack = new RecruitmentNodejsTestStack(app, 'MyTestStack', { table });
    Template.fromStack(stack).resourceCountIs('AWS::Lambda::Function', 1);
  });
});
