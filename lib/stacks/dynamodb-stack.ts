import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';

export class DynamoDBStack extends Stack {
  public readonly table: dynamodb.TableV2;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    this.table = new dynamodb.TableV2(this, 'DonationsTable', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      // demo only, so allowing ability to delete table
      removalPolicy: RemovalPolicy.DESTROY,
    });
  }
}
