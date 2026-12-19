import { APIGatewayProxyEvent } from 'aws-lambda';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import { donationHandler } from '../lib/src/lambdas/donations';

const dynamoMock = mockClient(DynamoDBDocumentClient);
const snsMock = mockClient(SNSClient);

const request = (body: string | null) => ({ body } as APIGatewayProxyEvent);

describe('donationHandler', () => {
  beforeEach(() => {
    dynamoMock.reset();
    snsMock.reset();
    process.env.TABLE_NAME = 'donations-table';
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('should return 400 when the body is not valid JSON', async () => {
    const result = await donationHandler(request('not json'));

    expect(result.statusCode).toBe(400);
  });

  test('should return 400 when there is no body', async () => {
    const result = await donationHandler(request(null));

    expect(result.statusCode).toBe(400);
  });

  test('should return 400 when userId is missing', async () => {
    const result = await donationHandler(request(JSON.stringify({})));

    expect(result.statusCode).toBe(400);
    expect(JSON.parse(result.body).message).toBe('userId is required');
    expect(dynamoMock.commandCalls(UpdateCommand)).toHaveLength(0);
  });

  test('should add one to the user donation count', async () => {
    dynamoMock.on(UpdateCommand).resolves({ Attributes: { donationCount: 1 } });

    await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    const [call] = dynamoMock.commandCalls(UpdateCommand);
    expect(call.args[0].input).toMatchObject({
      TableName: 'donations-table',
      Key: { userId: 'user-1' },
      UpdateExpression: 'ADD donationCount :one',
    });
  });

  test('should send the correct message if the user has made their first donation', async () => {
    dynamoMock.on(UpdateCommand).resolves({ Attributes: { donationCount: 1 } });

    const result = await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    expect(result.statusCode).toBe(200);
    expect(JSON.parse(result.body)).toEqual({
      userId: 'user-1',
      donationCount: 1,
      message: 'Thank you for your donation!',
    });
  });

  test('should send the correct message if the user has made multiple donations', async () => {
    dynamoMock.on(UpdateCommand).resolves({ Attributes: { donationCount: 3 } });

    const result = await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    expect(result.statusCode).toBe(200);
    expect(JSON.parse(result.body).message).toBe('Thank you for your 3 donations!');
  });

  test('should send a thank you message on the second donation', async () => {
    dynamoMock.on(UpdateCommand).resolves({ Attributes: { donationCount: 2 } });
    snsMock.on(PublishCommand).resolves({});

    await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    expect(snsMock.commandCalls(PublishCommand)).toHaveLength(1);
  });

  test('should send a thank you message on later donations', async () => {
    dynamoMock.on(UpdateCommand).resolves({ Attributes: { donationCount: 3 } });
    snsMock.on(PublishCommand).resolves({});

    await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    expect(snsMock.commandCalls(PublishCommand)).toHaveLength(1);
  });

  test('should not send a thank you message on the first donation', async () => {
    dynamoMock.on(UpdateCommand).resolves({ Attributes: { donationCount: 1 } });

    await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    expect(snsMock.commandCalls(PublishCommand)).toHaveLength(0);
  });

  test('should return 500 when database fails', async () => {
    dynamoMock.on(UpdateCommand).rejects(new Error('Database is down'));

    const result = await donationHandler(request(JSON.stringify({ userId: 'user-1' })));

    expect(result.statusCode).toBe(500);
    expect(JSON.parse(result.body).message).toBe('Internal server error');
  });
});
