const express = require('express');
const AWS = require('aws-sdk');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const sqs = new AWS.SQS({
  region: process.env.AWS_REGION || 'us-east-1'
});

const ses = new AWS.SES({
  region: process.env.AWS_REGION || 'us-east-1'
});

const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL;

// Send notification endpoint
app.post('/send', async (req, res) => {
  try {
    const { email, subject, message } = req.body;
    
    console.log(`Sending notification to ${email}: ${subject} - ${message}`);
    
    // Mock email sending (replace with actual SES in production)
    // const params = {
    //   Source: 'noreply@yourapp.com',
    //   Destination: { ToAddresses: [email] },
    //   Message: {
    //     Subject: { Data: subject },
    //     Body: { Text: { Data: message } }
    //   }
    // };
    // await ses.sendEmail(params).promise();
    
    res.json({ success: true, message: 'Notification sent' });
  } catch (error) {
    console.error('Notification error:', error);
    res.status(500).json({ error: 'Failed to send notification' });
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
        
        let notificationData = {};
        
        switch (body.type) {
          case 'ORDER_CREATED':
            notificationData = {
              email: body.userId,
              subject: 'Order Confirmation',
              message: `Your order ${body.orderId} has been created and is being processed.`
            };
            break;
            
          case 'PAYMENT_SUCCESS':
            notificationData = {
              email: body.userId || 'user@example.com',
              subject: 'Payment Successful',
              message: `Payment of $${body.amount} for order ${body.orderId} was successful.`
            };
            break;
            
          default:
            console.log('Unknown message type:', body.type);
            continue;
        }
        
        if (notificationData.email) {
          console.log(`Processing notification: ${notificationData.subject} to ${notificationData.email}`);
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
  res.json({ status: 'healthy', service: 'notification-service' });
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  console.log(`Notification service running on port ${PORT}`);
  processMessages(); // Start SQS polling
});