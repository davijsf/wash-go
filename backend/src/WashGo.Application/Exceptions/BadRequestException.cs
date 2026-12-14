namespace WashGo.Application.Exceptions;

/// <summary>Dados inválidos enviados pelo cliente (HTTP 400).</summary>
public class BadRequestException(string message) : Exception(message);
