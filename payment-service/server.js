const express = require('express');
const AWS = require('aws-sdk');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const sqs = new AWS.SQS({
  region: process.env.AWS_REGION || 'us-east-1'
});

const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL;
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://order-service:3002';

// Process payment (mock)
app.post('/process', async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    
    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock payment success (90% success rate)
    const success = Math.random() > 0.1;
    
    if (success) {
      // Update order status
      await axios.put(`${ORDER_SERVICE_URL}/${orderId}/status`, {
        status: 'paid'
      });
      
      // Send notification message
      if (SQS_QUEUE_URL) {
        await sqs.sendMessage({
          QueueUrl: SQS_QUEUE_URL,
          MessageBody: JSON.stringify({
            type: 'PAYMENT_SUCCESS',
            orderId,
            amount
          })
        }).promise();
      }
      
      res.json({ success: true, message: 'Payment processed successfully' });
    } else {
      await axios.put(`${ORDER_SERVICE_URL}/${orderId}/status`, {
        status: 'payment_failed'
      });
      
      res.status(400).json({ success: false, message: 'Payment failed' });
    }
  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// SQS message processor
const processMessages = async () => {
  if (!SQS_QUEUE_URL) return;
  
  try {
    const params = {
      QueueUrl: SQS_QUEUE_URL,
      MaxNumberOfMessages: 10,
      WaitTimeSeconds: 20
    };
    
    const data = await sqs.receiveMessage(params).promise();
    
    if (data.Messages) {
      for (const message of data.Messages) {
        const body = JSON.parse(message.Body);
        
        if (body.type === 'ORDER_CREATED') {
          console.log('Processing payment for order:', body.orderId);
          
          // Auto-process payment after 5 seconds
          setTimeout(async () => {
            try {
              await axios.post(`http://localhost:${PORT}/process`, {
                orderId: body.orderId,
                amount: body.total
              });
            } catch (error) {
              console.error('Auto payment processing failed:', error);
            }
          }, 5000);
        }
        
        // Delete processed message
        await sqs.deleteMessage({
          QueueUrl: SQS_QUEUE_URL,
          ReceiptHandle: message.ReceiptHandle
        }).promise();
      }
    }
  } catch (error) {
    console.error('SQS processing error:', error);
  }
  
  // Continue polling
  setTimeout(processMessages, 1000);
};

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'payment-service' });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`Payment service running on port ${PORT}`);
  processMessages(); // Start SQS polling
});