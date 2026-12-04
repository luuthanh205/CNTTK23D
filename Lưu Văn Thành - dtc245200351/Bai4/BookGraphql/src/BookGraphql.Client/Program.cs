using System.Net.Http.Json;
using System.Text.Json;

var baseUrl = args.Length > 0 ? args[0] : "http://localhost:5252";
using var http = new HttpClient { BaseAddress = new Uri(baseUrl) };

var compactQuery = """
    query {
      books {
        id
        title
      }
    }
    """;

var fullQuery = """
    query {
      books {
        id
        title
        author
        year
        genre
      }
    }
    """;

var invalidQuery = """
    query {
      books {
        id
        price
      }
    }
    """;

await SendQueryAsync(http, "1. Truy van rut gon (chi can id va title)", compactQuery);
await SendQueryAsync(http, "2. Truy van day du tat ca cac truong", fullQuery);
await SendQueryAsync(http, "3. Truy van loi yeu cau truong khong ho tro", invalidQuery);

static async Task SendQueryAsync(HttpClient http, string title, string query)
{
    Console.WriteLine($"=== {title} ===");
    try
    {
        var response = await http.PostAsJsonAsync("/graphql", new GraphqlRequest(query));
        var body = await response.Content.ReadFromJsonAsync<GraphqlResponse>();

        if (!response.IsSuccessStatusCode)
        {
            Console.WriteLine($"Loi {(int)response.StatusCode}: {string.Join("; ", body?.Errors ?? [])}\n");
            return;
        }

        var formattedJson = JsonSerializer.Serialize(body?.Data, new JsonSerializerOptions { WriteIndented = true });
        Console.WriteLine(formattedJson + "\n");
    }
    catch (HttpRequestException ex)
    {
        Console.WriteLine($"Loi ket noi may chu: {ex.Message}\n");
    }
}

record GraphqlRequest(string Query);
record GraphqlResponse(JsonElement? Data, string[]? Errors);