const express = require('express');
const jwt = require('jsonwebtoken');
const AWS = require('aws-sdk');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || 'us-east-1'
});

const sqs = new AWS.SQS({
  region: process.env.AWS_REGION || 'us-east-1'
});

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const ORDERS_TABLE = process.env.ORDERS_TABLE || 'orders';
const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL;

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Access denied' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Create order
app.post('/', authenticateToken, async (req, res) => {
  try {
    const { items } = req.body;
    const orderId = uuidv4();
    const total = items.reduce((sum, item) => sum + item.price, 0);
    
    const order = {
      id: orderId,
      userId: req.user.email,
      items,
      total,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    await dynamodb.put({
      TableName: ORDERS_TABLE,
      Item: order
    }).promise();
    
    // Send message to SQS for payment processing
    if (SQS_QUEUE_URL) {
      await sqs.sendMessage({
        QueueUrl: SQS_QUEUE_URL,
        MessageBody: JSON.stringify({
          type: 'ORDER_CREATED',
          orderId,
          userId: req.user.email,
          total
        })
      }).promise();
    }
    
    res.status(201).json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user orders
app.get('/', authenticateToken, async (req, res) => {
  try {
    const params = {
      TableName: ORDERS_TABLE,
      FilterExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': req.user.email
      }
    };
    
    const result = await dynamodb.scan(params).promise();
    res.json(result.Items);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update order status
app.put('/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    
    await dynamodb.update({
      TableName: ORDERS_TABLE,
      Key: { id: orderId },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status }
    }).promise();
    
    res.json({ message: 'Order status updated' });
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'order-service' });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Order service running on port ${PORT}`);
});