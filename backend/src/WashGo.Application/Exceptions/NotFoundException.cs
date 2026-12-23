namespace WashGo.Application.Exceptions;

/// <summary>Recurso não encontrado, ou que não pertence ao usuário (HTTP 404).</summary>
public class NotFoundException(string message) : Exception(message);
