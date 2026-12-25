using EduSubmit.Contracts;
using Microsoft.AspNetCore.SignalR.Client;

var connection = new HubConnectionBuilder()
    .WithUrl("http://localhost:5300/hubs/submissions")
    .WithAutomaticReconnect()
    .Build();

connection.On<string, string, int>("SubmissionGraded", (id, status, score) =>
{
    Console.WriteLine($"[{EduConstants.StudentTag}] SignalR: id={id} status={status} score={score}");
});

await connection.StartAsync();
Console.WriteLine($"[{EduConstants.StudentTag}] Connected to SignalR hub. Waiting...");
await Task.Delay(Timeout.Infinite);