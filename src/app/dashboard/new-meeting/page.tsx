'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createMeeting } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mic, Chrome, ArrowLeft } from 'lucide-react';

export default function NewMeetingPage() {
  const [title, setTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleStartRecording = async () => {
    if (!title.trim()) {
      setError('Please enter a meeting title');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const meeting = await createMeeting(title.trim());
      // Redirect to meeting page with recording instructions
      router.push(`/dashboard/meeting/${meeting.id}?start=true`);
    } catch (err) {
      console.error('Error creating meeting:', err);
      setError('Failed to create meeting. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      <div>
        <h1 className="text-3xl font-bold text-gray-900">Start New Recording</h1>
        <p className="text-gray-600 mt-1">
          Create a new meeting recording session
        </p>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Chrome className="h-5 w-5 mr-2" />
            Recording Instructions
          </CardTitle>
          <CardDescription>
            Follow these steps to record your Google Meet meeting
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">
                1
              </div>
              <div>
                <p className="text-sm font-medium">Install Chrome Extension</p>
                <p className="text-sm text-gray-600">
                  Make sure the Google Meet Recorder extension is installed and enabled
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">
                2
              </div>
              <div>
                <p className="text-sm font-medium">Join Google Meet</p>
                <p className="text-sm text-gray-600">
                  Navigate to your Google Meet call in a new tab
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">
                3
              </div>
              <div>
                <p className="text-sm font-medium">Start Recording</p>
                <p className="text-sm text-gray-600">
                  Click the extension icon and start recording
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Meeting Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Mic className="h-5 w-5 mr-2" />
            Meeting Details
          </CardTitle>
          <CardDescription>
            Enter the details for your meeting recording
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Meeting Title</Label>
            <Input
              id="title"
              placeholder="Enter meeting title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleStartRecording();
                }
              }}
            />
          </div>

          <Button
            onClick={handleStartRecording}
            disabled={isLoading}
            className="w-full"
            size="lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating Meeting...
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 mr-2" />
                Start Recording Session
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
