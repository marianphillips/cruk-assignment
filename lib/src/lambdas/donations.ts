import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));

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

    const message = donationCount > 1
      ? `Thank you for your ${donationCount} donations!`
      : 'Thank you for your donation!';

    return { statusCode: 200, body: JSON.stringify({ userId, donationCount, message }) };
  } catch (error) {
    console.error(JSON.stringify({ message: 'Failed to process donation', userId, error: (error as Error).message }));
    return { statusCode: 500, body: JSON.stringify({ message: 'Internal server error' }) };
  }
};
