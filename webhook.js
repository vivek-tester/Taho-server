const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Supabase Configuration
// In production, these should be environment variables.
const SUPABASE_URL = process.env.SUPABASE_URL || 'YOUR_SUPABASE_PROJECT_URL';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'YOUR_SUPABASE_SERVICE_ROLE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

app.post('/webhook', async (req, res) => {
  const event = req.body;
  const data = event.data;

  console.log(`Received Dodo event: ${event.type}`);

  // Assuming Dodo checkout passes 'userId' in metadata or custom_data
  // Example: customer.email or custom_data.user_id
  const userEmail = data.customer.email;
  
  if (!userEmail) {
      console.log('No user email found in webhook data');
      return res.status(400).send('Bad Request');
  }

  switch (event.type) {
    case 'subscription.active':
      console.log(`Unlocking Taho Pro for user: ${userEmail}`);
      await updateUserStatus(userEmail, true, 'active');
      break;

    case 'subscription.on_hold':
      console.log(`Subscription ON HOLD for user: ${userEmail}`);
      await updateUserStatus(userEmail, false, 'on_hold');
      break;

    case 'subscription.cancelled':
      console.log(`Subscription CANCELLED for user: ${userEmail}`);
      await updateUserStatus(userEmail, false, 'cancelled');
      break;

    case 'payment.succeeded':
      console.log(`Payment Succeeded: ${data.amount} ${data.currency}`);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  res.status(200).send('Webhook Received');
});

async function updateUserStatus(email, isPro, status) {
    try {
        const { data, error } = await supabase
            .from('users')
            .update({ 
                is_pro: isPro, 
                subscription_status: status,
                updated_at: new Date().toISOString()
            })
            .eq('email', email);

        if (error) {
            console.error('Error updating Supabase:', error);
        } else {
            console.log('Successfully updated Supabase for:', email);
        }
    } catch (err) {
        console.error('Exception updating Supabase:', err);
    }
}

app.get('/status', (req, res) => {
  res.send('Webhook server is running');
});

app.listen(PORT, () => {
  console.log(`Dodo Webhook server running on port ${PORT}`);
});
