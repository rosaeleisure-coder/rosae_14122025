import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';

async function testAPI() {
  console.log('Testing API endpoints...\n');

  try {
    // Test users endpoint
    console.log('1. Testing /api/users endpoint...');
    const usersResponse = await fetch(`${BASE_URL}/api/users`);
    if (usersResponse.ok) {
      const users = await usersResponse.json();
      console.log('✅ Users endpoint working');
      console.log(`Found ${users.length} users:`);
      users.forEach(user => {
        console.log(`- ${user.firstName || user.first_name} ${user.lastName || user.last_name} (${user.email}) - Role: ${user.role}`);
      });
    } else {
      console.log('❌ Users endpoint failed:', usersResponse.status);
    }

    console.log('\n' + '='.repeat(50) + '\n');

    // Test infrastructure issues endpoint
    console.log('2. Testing /api/infrastructure-issues endpoint...');
    const issuesResponse = await fetch(`${BASE_URL}/api/infrastructure-issues`);
    if (issuesResponse.ok) {
      const issuesData = await issuesResponse.json();
      console.log('✅ Infrastructure issues endpoint working');
      console.log(`Found ${issuesData.issues?.length || 0} issues`);
    } else {
      console.log('❌ Infrastructure issues endpoint failed:', issuesResponse.status);
      const errorText = await issuesResponse.text();
      console.log('Error details:', errorText);
    }

    console.log('\n' + '='.repeat(50) + '\n');

    // Test tasks endpoint
    console.log('3. Testing /api/tasks endpoint...');
    const tasksResponse = await fetch(`${BASE_URL}/api/tasks`);
    if (tasksResponse.ok) {
      const tasksData = await tasksResponse.json();
      console.log('✅ Tasks endpoint working');
      console.log(`Found ${tasksData.tasks?.length || 0} tasks`);
    } else {
      console.log('❌ Tasks endpoint failed:', tasksResponse.status);
      const errorText = await tasksResponse.text();
      console.log('Error details:', errorText);
    }

  } catch (error) {
    console.error('❌ API test failed:', error.message);
    console.log('\nNote: Make sure the server is running on http://localhost:5000');
  }
}

testAPI();