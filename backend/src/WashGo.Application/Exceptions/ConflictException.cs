namespace WashGo.Application.Exceptions;

/// <summary>Conflito com o estado atual, ex.: e-mail já cadastrado (HTTP 409).</summary>
public class ConflictException(string message) : Exception(message);
