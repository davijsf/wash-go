using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.Exceptions;

namespace WashGo.Api.Middleware;

/// <summary>
/// Converte exceções de negócio em respostas HTTP (ProblemDetails).
/// Qualquer outra exceção vira 500 genérico: o detalhe vai pro log, nunca pro cliente.
/// </summary>
public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, title, detail) = exception switch
        {
            BadRequestException e => (StatusCodes.Status400BadRequest, "Requisição inválida", e.Message),
            NotFoundException e => (404, "Não encontrado", e.Message),
            ConflictException e => (StatusCodes.Status409Conflict, "Conflito", e.Message),
            UnauthorizedAccessException e => (StatusCodes.Status401Unauthorized, "Não autorizado", e.Message),
            _ => (StatusCodes.Status500InternalServerError, "Erro interno",
            "Ocorreu um erro inesperado. Tente novamente.")
        };

        if (status == StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Erro não tratado em {Path}", context.Request.Path);

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(
            new ProblemDetails { Status = status, Title = title, Detail = detail },
            cancellationToken);

        return true;
    }
}
