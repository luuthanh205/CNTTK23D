using System.Collections.Concurrent;
using System.Globalization;
using System.Text;
using System.Text.Json;
using EduSubmit.Contracts;
using RabbitMQ.Client;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var statuses = new ConcurrentDictionary<int, string>();
var nextId = StudentInfo.SubmissionIdBase;

app.MapGet("/", () => Results.Ok(new
{
    service = "Submission.Api",
    student = StudentInfo.Mssv,
    status = "running"
}));

app.MapPost("/api/submissions", async (SubmitAssignmentRequest request, IConfiguration config, CancellationToken ct) =>
{
    if (request.AssignmentId <= 0 || string.IsNullOrWhiteSpace(request.StudentId) || string.IsNullOrWhiteSpace(request.AnswerText))
        return Results.BadRequest(new { error = "Invalid submission payload" });

    var submissionId = Interlocked.Increment(ref nextId);
    statuses[submissionId] = "Queued";

    var job = new GradingJobMessage(
        submissionId,
        request.AssignmentId,
        request.StudentId.Trim(),
        request.AnswerText.Trim(),
        DateTimeOffset.UtcNow);

    var factory = new ConnectionFactory
    {
        HostName = config["RabbitMq:HostName"] ?? "localhost",
        ClientProvidedName = $"Submission.Api-{StudentInfo.Mssv}"
    };

    await using var connection = await factory.CreateConnectionAsync(ct);
    await using var channel = await connection.CreateChannelAsync(cancellationToken: ct);

    await channel.QueueDeclareAsync(
        queue: MessagingNames.GradingQueue,
        durable: true,
        exclusive: false,
        autoDelete: false,
        arguments: null,
        cancellationToken: ct);

    var body = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(job));
    var props = new BasicProperties
    {
        ContentType = "application/json",
        MessageId = submissionId.ToString(CultureInfo.InvariantCulture),
        Type = nameof(GradingJobMessage),
        Persistent = true
    };

    await channel.BasicPublishAsync(
        exchange: string.Empty,
        routingKey: MessagingNames.GradingQueue,
        mandatory: false,
        basicProperties: props,
        body: body,
        cancellationToken: ct);

    var response = new SubmissionAcceptedResponse(submissionId, "Queued", $"/api/submissions/{submissionId}");
    return Results.Accepted(response.StatusUrl, response);
});

app.MapGet("/api/submissions/{submissionId:int}", (int submissionId) =>
{
    if (!statuses.TryGetValue(submissionId, out var status))
        return Results.NotFound();

    return Results.Ok(new SubmissionStatusResponse(submissionId, status));
});

app.Run();