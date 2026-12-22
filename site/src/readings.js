import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb'
import { fromCognitoIdentityPool } from '@aws-sdk/credential-provider-cognito-identity'
import { toReadings } from './utils'

const CACHE_KEY = 'weather-readings'

const region = __AWS_REGION__
const tableName = __TABLE_NAME__
const identityPoolId = __COGNITO_IDENTITY_POOL_ID__

let docClient

export const fetchReadings = async () => {
  docClient ??= DynamoDBDocumentClient.from(
    new DynamoDBClient({
      region,
      credentials: fromCognitoIdentityPool({
        clientConfig: { region },
        identityPoolId,
      }),
    })
  )
  // The table only holds two days of hourly readings, so one scan is enough.
  const result = await docClient.send(
    new ScanCommand({
      TableName: tableName,
      ProjectionExpression: '#timestamp, main_feels_like',
      ExpressionAttributeNames: { '#timestamp': 'timestamp' },
    })
  )
  return toReadings(result.Items ?? [])
}

export const loadCached = () => {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY))
    return Array.isArray(cached) ? cached : []
  } catch {
    return []
  }
}

export const saveCached = (readings) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(readings))
  } catch {
    // Storage can be unavailable (private mode); the page works without it.
  }
}
