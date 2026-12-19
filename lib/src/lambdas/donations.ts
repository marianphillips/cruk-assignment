import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sns = new SNSClient({});

export const donationHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  let userId: unknown;

  try {
    userId = JSON.parse(event.body ?? '{}').userId;
  } catch {
    userId = undefined;
  }

  if (typeof userId !== 'string' || !userId) {
    console.warn(JSON.stringify({ message: 'Invalid request', body: event.body }));
    return { statusCode: 400, body: JSON.stringify({ message: 'userId is required' }) };
  }

  try {
    const { Attributes } = await dynamo.send(new UpdateCommand({
      TableName: process.env.TABLE_NAME,
      Key: { userId },
      UpdateExpression: 'ADD donationCount :one',
      ExpressionAttributeValues: { ':one': 1 },
      ReturnValues: 'UPDATED_NEW',
    }));

    const donationCount = Attributes?.donationCount as number;
    console.log(JSON.stringify({ message: 'Donation recorded', userId, donationCount }));

    if (donationCount >= 2) {
      await sns.send(new PublishCommand({
        TopicArn: process.env.TOPIC_ARN,
        Message: JSON.stringify({ userId, message: 'Thank you for your generous donations!' }),
      }));
      console.log(JSON.stringify({ message: 'Thank you message sent', userId }));
    }

    const message = donationCount > 1
      ? `Thank you for your ${donationCount} donations!`
      : 'Thank you for your donation!';

    return { statusCode: 200, body: JSON.stringify({ userId, donationCount, message }) };
  } catch (error) {
    console.error(JSON.stringify({ message: 'Failed to process donation', userId, error: (error as Error).message }));
    return { statusCode: 500, body: JSON.stringify({ message: 'Internal server error' }) };
  }
};
