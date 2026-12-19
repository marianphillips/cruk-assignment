import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { RecruitmentNodejsTestStack } from '../lib/stacks/recruitment-nodejs-test-stack';

describe('RecruitmentNodejsTestStack', () => {
  test('creates the donation lambda', () => {
    const app = new App();
    const stack = new RecruitmentNodejsTestStack(app, 'MyTestStack');
    Template.fromStack(stack).resourceCountIs('AWS::Lambda::Function', 1);
  });
});
