import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { RecruitmentNodejsTestStack } from '../lib/stacks/recruitment-nodejs-test-stack';

describe('RecruitmentNodejsTestStack', () => {
  test('Empty Stack', () => {
    const app = new App();
    const stack = new RecruitmentNodejsTestStack(app, 'MyTestStack');
    const template = Template.fromStack(stack);
    expect(template.toJSON().Resources ?? {}).toEqual({});
  });
});
